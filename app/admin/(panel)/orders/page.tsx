import Link from "next/link";
import { formatPrice } from "@/lib/format";
import { listOrders, orderStatusLabel } from "@/lib/orders";
import { paymentMethodLabel } from "@/lib/payments/methods";

export default async function OrdersPage() {
  const orders = await listOrders();

  return (
    <div>
      <h1 className="mb-8 text-4xl">Orders</h1>
      {orders.length === 0 ? (
        <p className="text-muted">No orders yet.</p>
      ) : (
        <div className="overflow-x-auto bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-line text-xs tracking-wider text-muted uppercase">
              <tr>
                <th className="p-3">#</th>
                <th className="p-3">Date</th>
                <th className="p-3">Customer</th>
                <th className="p-3">Painting(s)</th>
                <th className="p-3">Total</th>
                <th className="p-3">Payment</th>
                <th className="p-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {orders.map((order) => (
                <tr key={order.id} className="hover:bg-paper">
                  <td className="p-3">
                    <Link href={`/admin/orders/${order.id}`} className="underline">
                      #{order.id}
                    </Link>
                  </td>
                  <td className="p-3 whitespace-nowrap">{new Date(order.created_at).toLocaleString("en-GB")}</td>
                  <td className="p-3">
                    {order.customer_name}
                    <br />
                    <span className="text-muted">{order.customer_email}</span>
                  </td>
                  <td className="p-3">{order.item_titles}</td>
                  <td className="p-3 whitespace-nowrap">{formatPrice(order.total, "en", order.currency)}</td>
                  <td className="p-3">{paymentMethodLabel[order.payment_method]}</td>
                  <td className="p-3">{orderStatusLabel[order.status]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
