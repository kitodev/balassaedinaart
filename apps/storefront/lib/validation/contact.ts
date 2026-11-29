import { z } from "zod";

export const contactSchema = z.object({
  name: z.string().trim().min(2).max(160),
  email: z.email().max(200),
  subject: z.string().trim().max(200).default(""),
  body: z.string().trim().min(5).max(5000),
});

export type ContactMessage = z.infer<typeof contactSchema>;
