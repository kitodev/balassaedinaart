/**
 * Minimal PayPal REST client (Orders v2 + Payments v2) built on fetch, so no SDK dependency is needed.
 */

export type PayPalMode = "sandbox" | "live"

export type PayPalClientOptions = {
  clientId: string
  clientSecret: string
  mode?: PayPalMode
  /** Overrides the API base URL (used by the tests' fake PayPal server). */
  apiBase?: string
}

export type PayPalLink = { href: string; rel: string; method?: string }

export type PayPalOrder = {
  id: string
  status: "CREATED" | "SAVED" | "APPROVED" | "VOIDED" | "COMPLETED" | "PAYER_ACTION_REQUIRED"
  links?: PayPalLink[]
  purchase_units?: {
    payments?: {
      authorizations?: { id: string; status: string }[]
      captures?: { id: string; status: string }[]
    }
  }[]
}

const API_BASE: Record<PayPalMode, string> = {
  sandbox: "https://api-m.sandbox.paypal.com",
  live: "https://api-m.paypal.com",
}

export class PayPalApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly body: unknown
  ) {
    super(message)
    this.name = "PayPalApiError"
  }
}

export class PayPalClient {
  private readonly base: string
  private token: { value: string; expiresAt: number } | null = null

  constructor(private readonly options: PayPalClientOptions) {
    this.base = options.apiBase ?? API_BASE[options.mode ?? "sandbox"]
  }

  private async accessToken(): Promise<string> {
    if (this.token && this.token.expiresAt > Date.now()) {
      return this.token.value
    }
    const credentials = Buffer.from(`${this.options.clientId}:${this.options.clientSecret}`).toString("base64")
    const response = await fetch(`${this.base}/v1/oauth2/token`, {
      method: "POST",
      headers: { Authorization: `Basic ${credentials}`, "Content-Type": "application/x-www-form-urlencoded" },
      body: "grant_type=client_credentials",
    })
    if (!response.ok) {
      throw new PayPalApiError(`PayPal authentication failed (${response.status})`, response.status, null)
    }
    const body = (await response.json()) as { access_token: string; expires_in: number }
    // Renew one minute before PayPal's expiry.
    this.token = { value: body.access_token, expiresAt: Date.now() + (body.expires_in - 60) * 1000 }
    return body.access_token
  }

  async request<T>(method: "GET" | "POST", path: string, body?: unknown, idempotencyKey?: string): Promise<T> {
    const headers: Record<string, string> = {
      Authorization: `Bearer ${await this.accessToken()}`,
      "Content-Type": "application/json",
    }
    if (idempotencyKey) {
      headers["PayPal-Request-Id"] = idempotencyKey
    }
    const response = await fetch(`${this.base}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    })
    const text = await response.text()
    const data = text ? JSON.parse(text) : {}
    if (!response.ok) {
      throw new PayPalApiError(`PayPal request ${method} ${path} failed (${response.status})`, response.status, data)
    }
    return data as T
  }
}
