import Link from "next/link";
import { notFound } from "next/navigation";
import { DeletePaintingForm } from "@/components/admin/DeletePaintingForm";
import { PaintingForm } from "@/components/admin/PaintingForm";
import { CURRENCY } from "@/lib/format";
import { getPaintingById, imageUrl } from "@/lib/paintings";

export default async function EditPaintingPage({ params, searchParams }: PageProps<"/admin/paintings/[id]">) {
  const { id } = await params;
  const { saved } = await searchParams;
  const painting = await getPaintingById(Number(id));
  if (!painting) notFound();

  return (
    <div>
      <header className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <h1 className="text-4xl">{painting.title}</h1>
        <div className="flex flex-col items-end gap-2 text-sm">
          {painting.is_published ? (
            <Link href={`/gallery/${painting.slug}`} target="_blank" className="underline">
              View on the website ↗
            </Link>
          ) : null}
          <DeletePaintingForm paintingId={painting.id} />
        </div>
      </header>
      <PaintingForm
        key={`${painting.updated_at.toISOString()}-${painting.images.map((image) => image.id).join("-")}`}
        currency={CURRENCY}
        saved={saved === "1"}
        initial={{
          id: painting.id,
          title: painting.title,
          slug: painting.slug,
          short_desc_de: painting.short_desc_de,
          short_desc_en: painting.short_desc_en,
          description_de: painting.description_de ?? "",
          description_en: painting.description_en ?? "",
          technique_de: painting.technique_de,
          technique_en: painting.technique_en,
          technique_desc_de: painting.technique_desc_de ?? "",
          technique_desc_en: painting.technique_desc_en ?? "",
          width_cm: painting.width_cm,
          height_cm: painting.height_cm,
          depth_cm: painting.depth_cm ?? "",
          year: painting.year ?? "",
          price: painting.price,
          frame_price: painting.frame_price ?? "",
          status: painting.status,
          is_published: Boolean(painting.is_published),
          is_featured: Boolean(painting.is_featured),
          sort_order: painting.sort_order,
          images: painting.images.map((image) => ({
            id: image.id,
            src: imageUrl(image.filename),
            altDe: image.alt_de,
            altEn: image.alt_en,
            sort_order: image.sort_order,
          })),
        }}
      />
    </div>
  );
}
