import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { logout } from "../actions/auth";

export const dynamic = "force-dynamic";

const links = [
  { href: "/admin", label: "Paintings" },
  { href: "/admin/paintings/new", label: "+ New painting" },
  { href: "/admin/orders", label: "Orders" },
  { href: "/admin/frames", label: "Frames" },
  { href: "/admin/messages", label: "Messages" },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await requireAdmin();
  return (
    <div className="min-h-dvh bg-sand md:grid md:grid-cols-[230px_1fr]">
      <aside className="border-b border-line bg-ink text-paper md:min-h-dvh md:border-b-0">
        <div className="p-6">
          <p className="font-serif text-2xl">BEA Admin</p>
          <p className="mt-1 truncate text-xs text-paper/60">{session.email}</p>
        </div>
        <nav aria-label="Admin menu">
          <ul className="flex flex-wrap gap-1 px-3 pb-4 md:flex-col">
            {links.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="block rounded px-3 py-2 text-sm hover:bg-white/10">
                  {link.label}
                </Link>
              </li>
            ))}
            <li>
              <a href="/" target="_blank" className="block rounded px-3 py-2 text-sm text-paper/70 hover:bg-white/10">
                Open website ↗
              </a>
            </li>
            <li>
              <form action={logout}>
                <button className="w-full rounded px-3 py-2 text-left text-sm text-paper/70 hover:bg-white/10">
                  Log out
                </button>
              </form>
            </li>
          </ul>
        </nav>
      </aside>
      <main className="p-5 md:p-10">{children}</main>
    </div>
  );
}
