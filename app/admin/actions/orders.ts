"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import type { FormState } from "@/lib/form-state";
import { InvalidTransitionError, changeOrderStatus, isOrderStatus } from "@/lib/orders";

export async function changeOrderStatusAction(_previous: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const status = String(form.get("status"));
  if (!isOrderStatus(status)) return { error: "Unknown status." };

  try {
    await changeOrderStatus(Number(form.get("id")), status);
  } catch (error) {
    if (error instanceof InvalidTransitionError) return { error: error.message };
    throw error;
  }
  revalidatePath("/", "layout");
  return { ok: true, message: "Status updated ✓" };
}
