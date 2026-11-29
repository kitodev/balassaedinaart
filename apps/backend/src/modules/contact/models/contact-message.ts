import { model } from "@medusajs/framework/utils"

/** A message sent with the storefront's contact form. */
const ContactMessage = model.define("contact_message", {
  id: model.id({ prefix: "cmsg" }).primaryKey(),
  name: model.text(),
  email: model.text(),
  subject: model.text().default(""),
  body: model.text(),
  locale: model.text().default("de-CH"),
  is_read: model.boolean().default(false),
})

export default ContactMessage
