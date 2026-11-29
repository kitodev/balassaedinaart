"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import type { FormState } from "@/lib/form-state";
import { PaintingSaveError, deletePainting, savePainting, uniqueSlug } from "@/lib/paintings/store";
import { ImageUploadError } from "@/lib/upload";
import { parseImageEdits, parsePaintingForm, toPaintingWrite, uploadedImages } from "@/lib/validation/painting";

function editPageUrl(id: number) {
  return `/admin/paintings/${id}?saved=1`;
}

export async function savePaintingAction(_previous: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const id = Number(form.get("id")) || null;

  const parsed = parsePaintingForm(form);
  if (!parsed.ok) return { error: parsed.error };

  let paintingId: number;
  try {
    const slug = await uniqueSlug(parsed.data.slug || parsed.data.title, id ?? 0);
    paintingId = await savePainting({
      id,
      row: toPaintingWrite(parsed.data, slug),
      newImages: uploadedImages(form),
      imageEdits: parseImageEdits(form),
    });
  } catch (error) {
    if (error instanceof PaintingSaveError || error instanceof ImageUploadError) return { error: error.message };
    throw error;
  }

  revalidatePath("/", "layout");
  redirect(editPageUrl(paintingId));
}

export async function deletePaintingAction(_previous: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const result = await deletePainting(Number(form.get("id")));
  if (!result.ok) return { error: result.reason };

  revalidatePath("/", "layout");
  redirect("/admin");
}
