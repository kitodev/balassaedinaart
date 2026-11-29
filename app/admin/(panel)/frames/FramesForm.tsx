"use client";

import { useFormSubmit } from "@/components/useFormSubmit";
import type { FormState } from "@/lib/form-state";
import { saveFramesAction } from "../../actions/frames";

type FrameRow = { id: number; nameDe: string; nameEn: string; color: string; active: boolean; sort: number };

export function FramesForm({ frames }: { frames: FrameRow[] }) {
  const { state, pending, onSubmit } = useFormSubmit<FormState>(saveFramesAction, {});
  return (
    <form onSubmit={onSubmit} className="mt-8 bg-white p-6 shadow-sm">
      <ul className="divide-y divide-line">
        {frames.map((frame) => (
          <li key={frame.id} className="grid grid-cols-[auto_1fr_1fr_auto_auto] items-center gap-4 py-4">
            <input type="hidden" name="frame_id" value={frame.id} />
            <input
              type="color"
              name={`color_${frame.id}`}
              defaultValue={frame.color}
              aria-label="Colour"
              className="h-10 w-12 cursor-pointer border border-line"
            />
            <input
              name={`name_de_${frame.id}`}
              defaultValue={frame.nameDe}
              aria-label="Name (German)"
              placeholder="Name (DE)"
              className="input"
            />
            <input
              name={`name_en_${frame.id}`}
              defaultValue={frame.nameEn}
              aria-label="Name (English)"
              placeholder="Name (EN)"
              className="input"
            />
            <input
              name={`sort_${frame.id}`}
              type="number"
              defaultValue={frame.sort}
              aria-label="Order"
              className="input w-16"
            />
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" name={`active_${frame.id}`} defaultChecked={frame.active} className="accent-ink" />{" "}
              Active
            </label>
          </li>
        ))}
      </ul>
      {state.error && (
        <p role="alert" className="mt-4 text-sm text-red-700">
          {state.error}
        </p>
      )}
      {state.ok && (
        <p role="status" className="mt-4 text-sm text-green-700">
          {state.message}
        </p>
      )}
      <button className="btn mt-6" disabled={pending}>
        Save
      </button>
    </form>
  );
}
