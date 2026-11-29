import Image from "next/image";
import Link from "next/link";
import { formatPrice, formatSize } from "@/lib/format";
import { getAllPaintingsAdmin, imageUrl, paintingStatusLabel, type PaintingStatus } from "@/lib/paintings";

const statusColor: Record<PaintingStatus, string> = {
  available: "bg-green-100 text-green-800",
  reserved: "bg-amber-100 text-amber-800",
  sold: "bg-stone-200 text-stone-700",
};

export default async function AdminPaintingsPage() {
  const paintings = await getAllPaintingsAdmin();

  return (
    <div>
      <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-4xl">Paintings</h1>
        <Link href="/admin/paintings/new" className="btn">
          + Upload a new painting
        </Link>
      </header>

      {paintings.length === 0 ? (
        <p className="text-muted">No paintings uploaded yet.</p>
      ) : (
        <div className="overflow-x-auto bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-line text-xs tracking-wider text-muted uppercase">
              <tr>
                <th className="p-3">Image</th>
                <th className="p-3">Title</th>
                <th className="p-3">Size</th>
                <th className="p-3">Price</th>
                <th className="p-3">Frame surcharge</th>
                <th className="p-3">Status</th>
                <th className="p-3">Visible</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {paintings.map((painting) => (
                <tr key={painting.id} className="hover:bg-paper">
                  <td className="p-3">
                    <div className="relative h-14 w-12 bg-sand">
                      {painting.images[0] && (
                        <Image
                          src={imageUrl(painting.images[0].filename)}
                          alt=""
                          fill
                          sizes="48px"
                          className="object-cover"
                        />
                      )}
                    </div>
                  </td>
                  <td className="p-3">
                    <Link
                      href={`/admin/paintings/${painting.id}`}
                      className="font-normal underline-offset-4 hover:underline"
                    >
                      {painting.title}
                    </Link>
                    {painting.is_featured ? <span className="ml-2 text-xs text-accent-dark">★ featured</span> : null}
                  </td>
                  <td className="p-3">{formatSize(painting.width_cm, painting.height_cm, null, "en")}</td>
                  <td className="p-3">{formatPrice(painting.price, "en")}</td>
                  <td className="p-3">
                    {painting.frame_price !== null ? `+ ${formatPrice(painting.frame_price, "en")}` : "—"}
                  </td>
                  <td className="p-3">
                    <span className={`rounded-full px-2 py-1 text-xs ${statusColor[painting.status]}`}>
                      {paintingStatusLabel[painting.status]}
                    </span>
                  </td>
                  <td className="p-3">{painting.is_published ? "Yes" : "Draft"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
