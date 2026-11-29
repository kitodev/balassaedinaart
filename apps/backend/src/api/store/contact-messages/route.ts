import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { createContactMessageWorkflow } from "../../../workflows/contact-messages"
import type { StoreCreateContactMessageType } from "./validators"

/** The storefront's contact form. Only the id is returned; messages are read in the admin. */
export async function POST(req: MedusaRequest<StoreCreateContactMessageType>, res: MedusaResponse) {
  const { result } = await createContactMessageWorkflow(req.scope).run({ input: req.validatedBody })
  res.status(201).json({ id: result.id })
}
