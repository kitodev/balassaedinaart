import { z } from "@medusajs/framework/zod"

export const AdminUpdateContactMessage = z.object({
  is_read: z.boolean(),
})

export type AdminUpdateContactMessageType = z.infer<typeof AdminUpdateContactMessage>
