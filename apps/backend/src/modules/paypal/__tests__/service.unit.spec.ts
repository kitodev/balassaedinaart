import PayPalProviderService, { sessionStatus, toPayPalAmount } from "../service"
import type { PayPalOrder } from "../client"

type Call = { method: string; path: string; body: unknown; headers: Record<string, string> }

/** A fake PayPal API: records every call and answers from the given routes. */
function mockPayPal(routes: Record<string, (body: unknown) => unknown>) {
  const calls: Call[] = []
  global.fetch = jest.fn(async (url: string | URL | Request, init?: RequestInit) => {
    const path = new URL(String(url)).pathname
    const method = init?.method ?? "GET"
    const body = typeof init?.body === "string" && init.body.startsWith("{") ? JSON.parse(init.body) : init?.body
    calls.push({ method, path, body, headers: (init?.headers ?? {}) as Record<string, string> })
    if (path === "/v1/oauth2/token") {
      return new Response(JSON.stringify({ access_token: "token", expires_in: 3600 }), { status: 200 })
    }
    const handler = routes[`${method} ${path}`]
    if (!handler) {
      return new Response(JSON.stringify({ name: "NOT_FOUND" }), { status: 404 })
    }
    return new Response(JSON.stringify(handler(body)), { status: 200 })
  }) as unknown as typeof fetch
  return calls
}

const provider = () =>
  new PayPalProviderService({}, { clientId: "id", clientSecret: "secret", apiBase: "https://paypal.test" })

const order = (status: PayPalOrder["status"], payments?: NonNullable<PayPalOrder["purchase_units"]>[number]["payments"]): PayPalOrder => ({
  id: "ORDER-1",
  status,
  purchase_units: [{ payments }],
})

describe("PayPal provider", () => {
  it("validates its options", () => {
    expect(() => PayPalProviderService.validateOptions({ clientId: "x" })).toThrow("clientSecret")
    expect(() => PayPalProviderService.validateOptions({ clientId: "x", clientSecret: "y" })).not.toThrow()
  })

  it("initiatePayment creates an AUTHORIZE order in the cart currency and returns the approval link", async () => {
    const calls = mockPayPal({
      "POST /v2/checkout/orders": () => ({
        id: "ORDER-1",
        status: "PAYER_ACTION_REQUIRED",
        links: [{ rel: "payer-action", href: "https://paypal.test/approve/ORDER-1" }],
      }),
    })
    const result = await provider().initiatePayment({
      amount: 505,
      currency_code: "chf",
      data: { session_id: "payses_1", return_url: "https://shop/return", cancel_url: "https://shop/cart" },
      context: { idempotency_key: "key-1" },
    })

    expect(result).toMatchObject({
      id: "ORDER-1",
      status: "pending",
      data: { order_id: "ORDER-1", approval_url: "https://paypal.test/approve/ORDER-1", currency_code: "CHF" },
    })
    const create = calls.find((call) => call.path === "/v2/checkout/orders")!
    expect(create.body).toMatchObject({
      intent: "AUTHORIZE",
      purchase_units: [{ custom_id: "payses_1", amount: { currency_code: "CHF", value: "505.00" } }],
      payment_source: { paypal: { experience_context: { return_url: "https://shop/return", cancel_url: "https://shop/cart" } } },
    })
    expect(create.headers["PayPal-Request-Id"]).toBe("key-1")
  })

  it("authorizePayment authorizes an approved order", async () => {
    const calls = mockPayPal({
      "GET /v2/checkout/orders/ORDER-1": () => order("APPROVED"),
      "POST /v2/checkout/orders/ORDER-1/authorize": () => order("COMPLETED", { authorizations: [{ id: "AUTH-1", status: "CREATED" }] }),
    })
    const result = await provider().authorizePayment({ data: { order_id: "ORDER-1" } })
    expect(result).toEqual({ status: "authorized", data: { order_id: "ORDER-1", authorization_id: "AUTH-1" } })
    expect(calls.filter((call) => call.path.endsWith("/authorize"))).toHaveLength(1)
  })

  it("authorizePayment does not authorize an order the customer has not approved", async () => {
    const calls = mockPayPal({ "GET /v2/checkout/orders/ORDER-1": () => order("PAYER_ACTION_REQUIRED") })
    const result = await provider().authorizePayment({ data: { order_id: "ORDER-1" } })
    expect(result.status).toBe("requires_more")
    expect(calls.some((call) => call.path.endsWith("/authorize"))).toBe(false)
  })

  it("capturePayment captures the authorization once", async () => {
    const calls = mockPayPal({
      "POST /v2/payments/authorizations/AUTH-1/capture": () => ({ id: "CAPTURE-1", status: "COMPLETED" }),
    })
    const first = await provider().capturePayment({ data: { order_id: "ORDER-1", authorization_id: "AUTH-1" } })
    expect(first.data).toMatchObject({ capture_id: "CAPTURE-1" })
    await provider().capturePayment({ data: first.data })
    expect(calls.filter((call) => call.path.endsWith("/capture"))).toHaveLength(1)
  })

  it("capturePayment refuses an unauthorized payment", async () => {
    mockPayPal({})
    await expect(provider().capturePayment({ data: { order_id: "ORDER-1" } })).rejects.toThrow("not authorized")
  })

  it("refundPayment refunds the given amount of the capture", async () => {
    const calls = mockPayPal({ "POST /v2/payments/captures/CAPTURE-1/refund": () => ({ id: "REFUND-1" }) })
    await provider().refundPayment({ amount: 60, data: { capture_id: "CAPTURE-1", currency_code: "CHF" } })
    expect(calls.at(-1)!.body).toEqual({ amount: { value: "60.00", currency_code: "CHF" } })
  })

  it("cancelPayment voids an open authorization, but not a captured payment", async () => {
    const calls = mockPayPal({ "POST /v2/payments/authorizations/AUTH-1/void": () => ({}) })
    await provider().cancelPayment({ data: { authorization_id: "AUTH-1" } })
    await provider().cancelPayment({ data: { authorization_id: "AUTH-1", capture_id: "CAPTURE-1" } })
    expect(calls.filter((call) => call.path.endsWith("/void"))).toHaveLength(1)
  })

  it("failed PayPal requests surface as errors", async () => {
    mockPayPal({})
    await expect(provider().getPaymentStatus({ data: { order_id: "ORDER-404" } })).rejects.toThrow("404")
  })
})

describe("PayPal helpers", () => {
  it("toPayPalAmount writes two decimals", () => {
    expect(toPayPalAmount(480)).toBe("480.00")
    expect(toPayPalAmount(12.5)).toBe("12.50")
  })

  it.each([
    [order("CREATED"), "requires_more"],
    [order("PAYER_ACTION_REQUIRED"), "requires_more"],
    [order("APPROVED"), "pending"],
    [order("VOIDED"), "canceled"],
    [order("COMPLETED", { authorizations: [{ id: "A", status: "CREATED" }] }), "authorized"],
    [order("COMPLETED", { captures: [{ id: "C", status: "COMPLETED" }] }), "captured"],
  ])("sessionStatus %#", (paypalOrder, expected) => {
    expect(sessionStatus(paypalOrder)).toBe(expected)
  })
})
