import { getAllFrames } from "@/lib/paintings";
import { FramesForm } from "./FramesForm";

export default async function FramesPage() {
  const frames = await getAllFrames();
  return (
    <div className="max-w-2xl">
      <h1 className="text-4xl">Frames</h1>
      <p className="mt-2 text-muted">
        These frame colours can be chosen for every painting that has the “Can be ordered with a frame” option switched
        on. The surcharge is set per painting. Give every frame a German and an English name.
      </p>
      <FramesForm
        frames={frames.map((f) => ({
          id: f.id,
          nameDe: f.name_de,
          nameEn: f.name_en,
          color: f.color_hex,
          active: Boolean(f.is_active),
          sort: f.sort_order,
        }))}
      />
    </div>
  );
}
