import type { Metadata } from "next";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Login", robots: { index: false, follow: false } };

export default function LoginPage() {
  return (
    <main className="grid min-h-dvh place-items-center bg-sand px-5">
      <div className="w-full max-w-sm bg-white p-8 shadow-sm">
        <h1 className="text-3xl">Admin login</h1>
        <p className="mt-1 text-sm text-muted">Balassa Edina Arts</p>
        <LoginForm />
      </div>
    </main>
  );
}
