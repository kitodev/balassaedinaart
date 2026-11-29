import { PaintingForm, emptyPainting } from "@/components/admin/PaintingForm";
import { CURRENCY } from "@/lib/format";

export default function NewPaintingPage() {
  return (
    <div>
      <h1 className="mb-8 text-4xl">Upload a new painting</h1>
      <PaintingForm initial={emptyPainting} currency={CURRENCY} />
    </div>
  );
}
