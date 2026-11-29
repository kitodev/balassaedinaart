import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"

/** The contact form messages, newest first. */
export async function GET(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const limit = Math.min(Number(req.query.limit) || 50, 200)
  const offset = Number(req.query.offset) || 0
  const { data, metadata } = await query.graph({
    entity: "contact_message",
    fields: ["id", "name", "email", "subject", "body", "locale", "is_read", "created_at"],
    pagination: { take: limit, skip: offset, order: { created_at: "DESC" } },
  })
  res.json({ messages: data, count: metadata?.count ?? data.length, limit, offset })
}
