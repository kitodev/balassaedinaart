"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";
import type { FormState } from "@/lib/form-state";

const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;
const text = (form: FormData, key: string) =>
  String(form.get(key) ?? "")
    .trim()
    .slice(0, 80);

export async function saveFramesAction(_previous: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const ids = form.getAll("frame_id").map(Number);

  const frames = ids.map((id) => ({
    id,
    nameDe: text(form, `name_de_${id}`),
    nameEn: text(form, `name_en_${id}`),
    color: String(form.get(`color_${id}`) ?? ""),
    active: form.get(`active_${id}`) === "on",
    sort: Number(form.get(`sort_${id}`)) || 0,
  }));
  if (frames.some((frame) => !frame.nameDe || !frame.nameEn || !HEX_COLOR.test(frame.color))) {
    return { error: "Every frame needs a German name, an English name and a valid colour." };
  }

  for (const frame of frames) {
    await query(
      "UPDATE frames SET name_de = ?, name_en = ?, color_hex = ?, is_active = ?, sort_order = ? WHERE id = ?",
      [frame.nameDe, frame.nameEn, frame.color, frame.active ? 1 : 0, frame.sort, frame.id],
    );
  }
  revalidatePath("/", "layout");
  return { ok: true, message: "Frames saved ✓" };
}
