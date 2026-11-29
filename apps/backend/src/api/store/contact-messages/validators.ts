import { z } from "@medusajs/framework/zod"

export const StoreCreateContactMessage = z.object({
  name: z.string().trim().min(2).max(160),
  email: z.string().trim().email().max(200),
  subject: z.string().trim().max(200).default(""),
  body: z.string().trim().min(5).max(5000),
  locale: z.string().max(10).default("de-CH"),
})

export type StoreCreateContactMessageType = z.infer<typeof StoreCreateContactMessage>
