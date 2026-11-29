import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { updateContactMessageWorkflow } from "../../../../workflows/contact-messages"
import type { AdminUpdateContactMessageType } from "../validators"

/** Marks a message as read or unread. */
export async function POST(req: AuthenticatedMedusaRequest<AdminUpdateContactMessageType>, res: MedusaResponse) {
  const { result } = await updateContactMessageWorkflow(req.scope).run({
    input: { id: req.params.id, is_read: req.validatedBody.is_read },
  })
  res.json({ message: result })
}
