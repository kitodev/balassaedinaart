import { notFound } from "next/navigation";
import { OrderStatusForm } from "@/components/admin/OrderStatusForm";
import { formatPrice } from "@/lib/format";
import { allowedNextStatuses, getOrderWithItems, orderStatusLabel } from "@/lib/orders";
import { paymentMethodLabel } from "@/lib/payments/methods";

const dateTime = (date: Date) => new Date(date).toLocaleString("en-GB");

export default async function OrderDetailPage({ params }: PageProps<"/admin/orders/[id]">) {
  const { id } = await params;
  const order = await getOrderWithItems(Number(id));
  if (!order) notFound();
  const nextStatuses = allowedNextStatuses(order.status);
  const price = (amount: number) => formatPrice(amount, "en", order.currency);

  return (
    <div className="max-w-3xl">
      <h1 className="text-4xl">Order #{order.id}</h1>
      <p className="mt-1 text-muted">
        {dateTime(order.created_at)} · {paymentMethodLabel[order.payment_method]} · site language:{" "}
        {order.locale.toUpperCase()}
      </p>

      {order.status === "refund_needed" && (
        <p role="alert" className="mt-6 rounded-md border border-red-200 bg-red-50 p-4 text-red-900">
          The customer has paid, but the painting was bought by someone else in the meantime. Refund the amount to the
          customer (in Stripe / PayPal), then set the order to “Cancelled”.
        </p>
      )}

      <section className="mt-8 bg-white p-6 shadow-sm">
        <h2 className="text-2xl">Status: {orderStatusLabel[order.status]}</h2>
        {order.expires_at && (order.status === "pending" || order.status === "awaiting_transfer") && (
          <p className="mt-1 text-sm text-muted">The reservation expires: {dateTime(order.expires_at)}</p>
        )}
        {nextStatuses.length > 0 ? (
          <OrderStatusForm
            orderId={order.id}
            options={nextStatuses.map((status) => ({ value: status, label: orderStatusLabel[status] }))}
          />
        ) : (
          <p className="mt-3 text-sm text-muted">This status is final and cannot be changed.</p>
        )}
        <p className="mt-3 text-sm text-muted">
          “Paid” → the painting becomes “Sold”. “Cancelled” → the painting can be bought again. For bank transfers set
          “Paid” once the money has arrived.
        </p>
      </section>

      <section className="mt-6 bg-white p-6 shadow-sm">
        <h2 className="text-2xl">Items</h2>
        <ul className="mt-3 divide-y divide-line">
          {order.items.map((item) => (
            <li key={item.id} className="flex justify-between py-2">
              <span>
                {item.title} –{" "}
                {item.frame_name ? `${item.frame_name} frame (+${price(item.frame_price)})` : "without frame"}
              </span>
              <span>{price(item.line_total)}</span>
            </li>
          ))}
          <li className="flex justify-between py-2">
            <span>Shipping</span>
            <span>{price(order.shipping)}</span>
          </li>
          <li className="flex justify-between py-2 text-lg">
            <span>Total</span>
            <span>{price(order.total)}</span>
          </li>
        </ul>
      </section>

      <section className="mt-6 grid gap-6 bg-white p-6 shadow-sm sm:grid-cols-2">
        <div>
          <h2 className="text-2xl">Customer</h2>
          <p className="mt-2">
            {order.customer_name}
            <br />
            <a href={`mailto:${order.customer_email}`} className="underline">
              {order.customer_email}
            </a>
            <br />
            {order.customer_phone}
          </p>
        </div>
        <div>
          <h2 className="text-2xl">Shipping address</h2>
          <address className="mt-2 not-italic">
            {order.ship_zip} {order.ship_city}
            <br />
            {order.ship_address}
            <br />
            {order.ship_country}
          </address>
        </div>
        {order.note && (
          <p className="sm:col-span-2">
            <strong>Note:</strong> {order.note}
          </p>
        )}
        {order.payment_ref && (
          <p className="text-xs text-muted sm:col-span-2">Payment reference: {order.payment_ref}</p>
        )}
      </section>
    </div>
  );
}
