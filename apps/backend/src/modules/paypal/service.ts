import { AbstractPaymentProvider, BigNumber, MedusaError, PaymentActions } from "@medusajs/framework/utils"
import type {
  AuthorizePaymentInput,
  AuthorizePaymentOutput,
  CancelPaymentInput,
  CancelPaymentOutput,
  CapturePaymentInput,
  CapturePaymentOutput,
  DeletePaymentInput,
  DeletePaymentOutput,
  GetPaymentStatusInput,
  GetPaymentStatusOutput,
  InitiatePaymentInput,
  InitiatePaymentOutput,
  PaymentSessionStatus,
  ProviderWebhookPayload,
  RefundPaymentInput,
  RefundPaymentOutput,
  RetrievePaymentInput,
  RetrievePaymentOutput,
  UpdatePaymentInput,
  UpdatePaymentOutput,
  WebhookActionResult,
} from "@medusajs/framework/types"
import { PayPalClient, type PayPalClientOptions, type PayPalOrder } from "./client"

export type PayPalOptions = PayPalClientOptions & {
  /** Shown on the PayPal approval page. */
  brandName?: string
}

/** What the provider keeps in the payment session's `data`. */
export type PayPalSessionData = {
  order_id?: string
  approval_url?: string
  authorization_id?: string
  capture_id?: string
  currency_code?: string
  return_url?: string
  cancel_url?: string
  session_id?: string
}

/** Medusa amounts are in major units; PayPal wants a string with two decimals (CHF, EUR, ...). */
export function toPayPalAmount(amount: unknown): string {
  return new BigNumber(amount as number).numeric.toFixed(2)
}

/** Maps a PayPal order status to a Medusa payment session status. */
export function sessionStatus(order: PayPalOrder): PaymentSessionStatus {
  const payments = order.purchase_units?.[0]?.payments
  if (payments?.captures?.some((capture) => capture.status === "COMPLETED")) {
    return "captured"
  }
  if (payments?.authorizations?.some((authorization) => ["CREATED", "CAPTURED"].includes(authorization.status))) {
    return "authorized"
  }
  switch (order.status) {
    case "APPROVED":
      return "pending"
    case "VOIDED":
      return "canceled"
    case "CREATED":
    case "SAVED":
    case "PAYER_ACTION_REQUIRED":
      return "requires_more"
    default:
      return "pending"
  }
}

/**
 * PayPal payment provider (id `pp_paypal_paypal`). Flow:
 * 1. initiatePayment creates a PayPal order (intent AUTHORIZE) and returns the approval URL.
 * 2. The storefront sends the customer to PayPal; after approval PayPal redirects back to the storefront.
 * 3. The storefront completes the cart; authorizePayment authorizes the approved order.
 * 4. The merchant captures the payment in the Medusa admin (like card payments).
 */
class PayPalProviderService extends AbstractPaymentProvider<PayPalOptions> {
  static identifier = "paypal"

  private readonly client: PayPalClient

  static validateOptions(options: Record<string, unknown>): void {
    if (!options.clientId || !options.clientSecret) {
      throw new MedusaError(MedusaError.Types.INVALID_DATA, "PayPal needs the clientId and clientSecret options.")
    }
  }

  constructor(container: Record<string, unknown>, options: PayPalOptions) {
    super(container, options)
    this.client = new PayPalClient(options)
  }

  private orderId(data: Record<string, unknown> | undefined): string {
    const id = (data as PayPalSessionData | undefined)?.order_id
    if (!id) {
      throw new MedusaError(MedusaError.Types.INVALID_DATA, "The payment session has no PayPal order.")
    }
    return id
  }

  private async createOrder(
    amount: unknown,
    currencyCode: string,
    data: PayPalSessionData,
    idempotencyKey?: string
  ): Promise<PayPalSessionData> {
    const order = await this.client.request<PayPalOrder>(
      "POST",
      "/v2/checkout/orders",
      {
        intent: "AUTHORIZE",
        purchase_units: [
          {
            custom_id: data.session_id,
            amount: { currency_code: currencyCode.toUpperCase(), value: toPayPalAmount(amount) },
          },
        ],
        payment_source: {
          paypal: {
            experience_context: {
              brand_name: this.config.brandName,
              shipping_preference: "NO_SHIPPING",
              user_action: "CONTINUE",
              return_url: data.return_url,
              cancel_url: data.cancel_url,
            },
          },
        },
      },
      idempotencyKey
    )
    const approval = order.links?.find((link) => link.rel === "payer-action" || link.rel === "approve")
    return { ...data, order_id: order.id, approval_url: approval?.href, currency_code: currencyCode.toUpperCase() }
  }

  async initiatePayment({ amount, currency_code, data, context }: InitiatePaymentInput): Promise<InitiatePaymentOutput> {
    const session = await this.createOrder(amount, currency_code, (data ?? {}) as PayPalSessionData, context?.idempotency_key)
    return { id: session.order_id!, status: "pending", data: session }
  }

  async updatePayment({ amount, currency_code, data }: UpdatePaymentInput): Promise<UpdatePaymentOutput> {
    // The amount of an existing PayPal order cannot be changed before approval, so a new order is created.
    const session = await this.createOrder(amount, currency_code, (data ?? {}) as PayPalSessionData)
    return { status: "pending", data: session }
  }

  async authorizePayment({ data }: AuthorizePaymentInput): Promise<AuthorizePaymentOutput> {
    const orderId = this.orderId(data)
    let order = await this.client.request<PayPalOrder>("GET", `/v2/checkout/orders/${orderId}`)
    if (order.status === "APPROVED") {
      order = await this.client.request<PayPalOrder>("POST", `/v2/checkout/orders/${orderId}/authorize`, {}, `authorize-${orderId}`)
    }
    const authorization = order.purchase_units?.[0]?.payments?.authorizations?.[0]
    return {
      status: sessionStatus(order),
      data: { ...data, authorization_id: authorization?.id ?? (data as PayPalSessionData).authorization_id },
    }
  }

  async capturePayment({ data }: CapturePaymentInput): Promise<CapturePaymentOutput> {
    const session = (data ?? {}) as PayPalSessionData
    if (session.capture_id) {
      return { data: session }
    }
    if (!session.authorization_id) {
      throw new MedusaError(MedusaError.Types.INVALID_DATA, "The PayPal payment is not authorized yet.")
    }
    const capture = await this.client.request<{ id: string }>(
      "POST",
      `/v2/payments/authorizations/${session.authorization_id}/capture`,
      { final_capture: true },
      `capture-${session.authorization_id}`
    )
    return { data: { ...session, capture_id: capture.id } }
  }

  async refundPayment({ amount, data }: RefundPaymentInput): Promise<RefundPaymentOutput> {
    const session = (data ?? {}) as PayPalSessionData
    if (!session.capture_id) {
      throw new MedusaError(MedusaError.Types.INVALID_DATA, "Only a captured PayPal payment can be refunded.")
    }
    await this.client.request("POST", `/v2/payments/captures/${session.capture_id}/refund`, {
      amount: { value: toPayPalAmount(amount), currency_code: session.currency_code },
    })
    return { data: session }
  }

  async cancelPayment({ data }: CancelPaymentInput): Promise<CancelPaymentOutput> {
    const session = (data ?? {}) as PayPalSessionData
    if (session.authorization_id && !session.capture_id) {
      await this.client.request("POST", `/v2/payments/authorizations/${session.authorization_id}/void`, {})
    }
    return { data: session }
  }

  async deletePayment({ data }: DeletePaymentInput): Promise<DeletePaymentOutput> {
    // An unapproved PayPal order simply expires; nothing to clean up.
    return { data }
  }

  async retrievePayment({ data }: RetrievePaymentInput): Promise<RetrievePaymentOutput> {
    const order = await this.client.request<PayPalOrder>("GET", `/v2/checkout/orders/${this.orderId(data)}`)
    return { data: { ...data, paypal_order: order } }
  }

  async getPaymentStatus({ data }: GetPaymentStatusInput): Promise<GetPaymentStatusOutput> {
    const order = await this.client.request<PayPalOrder>("GET", `/v2/checkout/orders/${this.orderId(data)}`)
    return { status: sessionStatus(order), data }
  }

  async getWebhookActionAndData(_payload: ProviderWebhookPayload["payload"]): Promise<WebhookActionResult> {
    // The redirect flow completes the cart on return, so webhooks are not needed.
    return { action: PaymentActions.NOT_SUPPORTED }
  }
}

export default PayPalProviderService
