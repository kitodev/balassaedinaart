import createIntlProxy from "next-intl/middleware";
import { routing } from "@/i18n/routing";

export const proxy = createIntlProxy(routing);

export const config = {
  // Everything except the API routes, Next internals and files with an extension
  matcher: ["/((?!api|_next|_vercel|.*\\..*).*)"],
};
