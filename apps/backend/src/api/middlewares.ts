import { defineMiddlewares, validateAndTransformBody } from "@medusajs/framework/http"
import { AdminUpdateContactMessage } from "./admin/contact-messages/validators"
import { StoreCreateContactMessage } from "./store/contact-messages/validators"

export default defineMiddlewares({
  routes: [
    {
      matcher: "/store/contact-messages",
      methods: ["POST"],
      middlewares: [validateAndTransformBody(StoreCreateContactMessage)],
    },
    {
      matcher: "/admin/contact-messages/:id",
      methods: ["POST"],
      middlewares: [validateAndTransformBody(AdminUpdateContactMessage)],
    },
  ],
})
