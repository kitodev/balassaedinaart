import { handleStripeEvent } from "@/lib/checkout/stripe-flow";
import { stripe } from "@/lib/payments/stripe";

// Stripe Dashboard → Developers → Webhooks → endpoint: https://<domain>/api/stripe/webhook
// Events: checkout.session.completed, checkout.session.async_payment_succeeded,
//            checkout.session.expired, checkout.session.async_payment_failed
export async function POST(request: Request) {
  const signature = request.headers.get("stripe-signature");
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!signature || !secret) return new Response("Missing signature", { status: 400 });

  let event;
  try {
    event = stripe().webhooks.constructEvent(await request.text(), signature, secret);
  } catch {
    return new Response("Invalid signature", { status: 400 });
  }

  await handleStripeEvent(event);
  return Response.json({ received: true });
}
