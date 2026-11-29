"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";

export async function markMessageReadAction(form: FormData) {
  await requireAdmin();
  await query("UPDATE messages SET is_read = 1 WHERE id = ?", [Number(form.get("id"))]);
  revalidatePath("/admin/messages");
}
