"use client";

import { useTranslations } from "next-intl";
import { useEffect, useTransition } from "react";
import { login, logout, register, type AccountState } from "@/app/actions/account";
import { Link, useRouter } from "@/i18n/navigation";
import { useFormSubmit } from "./useFormSubmit";

/** Only paths inside the shop are allowed as the page to return to after logging in. */
const safeNext = (next: string | undefined) => (next && /^\/(?!\/)/.test(next) ? next : "/account");

function useAfterSuccess(state: AccountState, next: string | undefined) {
  const router = useRouter();
  useEffect(() => {
    if (!state.ok) return;
    router.push(safeNext(next));
    router.refresh();
  }, [state.ok, next, router]);
}

function ErrorMessage({ state }: { state: AccountState }) {
  const t = useTranslations("account.errors");
  if (!state.error) return null;
  return (
    <p role="alert" className="rounded-sm bg-red-50 p-3 text-sm text-red-800">
      {t(state.error)}
    </p>
  );
}

export function LoginForm({ next }: { next?: string }) {
  const t = useTranslations("account");
  const { state, pending, onSubmit } = useFormSubmit<AccountState>(login, { ok: false });
  useAfterSuccess(state, next);

  return (
    <form onSubmit={onSubmit} className="grid gap-4">
      <div>
        <label htmlFor="login-email" className="label">
          {t("email")}
        </label>
        <input id="login-email" name="email" type="email" required autoComplete="email" className="input" />
      </div>
      <div>
        <label htmlFor="login-password" className="label">
          {t("password")}
        </label>
        <input
          id="login-password"
          name="password"
          type="password"
          required
          autoComplete="current-password"
          className="input"
        />
      </div>
      <ErrorMessage state={state} />
      <button type="submit" disabled={pending} className="btn">
        {pending ? t("loggingIn") : t("login")}
      </button>
      <p className="text-sm text-muted">{t("forgot")}</p>
      <p className="text-sm">
        {t("noAccount")}{" "}
        <Link
          href={next ? { pathname: "/account/register", query: { next } } : "/account/register"}
          className="underline underline-offset-4"
        >
          {t("createOne")}
        </Link>
      </p>
    </form>
  );
}

export function RegisterForm({ next }: { next?: string }) {
  const t = useTranslations("account");
  const { state, pending, onSubmit } = useFormSubmit<AccountState>(register, { ok: false });
  useAfterSuccess(state, next);

  return (
    <form onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2">
      <div>
        <label htmlFor="register-first" className="label">
          {t("firstName")}
        </label>
        <input id="register-first" name="firstName" required autoComplete="given-name" className="input" />
      </div>
      <div>
        <label htmlFor="register-last" className="label">
          {t("lastName")}
        </label>
        <input id="register-last" name="lastName" required autoComplete="family-name" className="input" />
      </div>
      <div className="sm:col-span-2">
        <label htmlFor="register-email" className="label">
          {t("email")}
        </label>
        <input id="register-email" name="email" type="email" required autoComplete="email" className="input" />
      </div>
      <div className="sm:col-span-2">
        <label htmlFor="register-password" className="label">
          {t("password")}
        </label>
        <input
          id="register-password"
          name="password"
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
          aria-describedby="register-password-hint"
          className="input"
        />
        <p id="register-password-hint" className="mt-1 text-xs text-muted">
          {t("passwordHint")}
        </p>
      </div>
      <div className="sm:col-span-2">
        <ErrorMessage state={state} />
      </div>
      <button type="submit" disabled={pending} className="btn sm:col-span-2">
        {pending ? t("registering") : t("register")}
      </button>
      <p className="text-sm sm:col-span-2">
        {t("haveAccount")}{" "}
        <Link href="/account/login" className="underline underline-offset-4">
          {t("toLogin")}
        </Link>
      </p>
    </form>
  );
}

export function LogoutButton() {
  const t = useTranslations("account");
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          await logout();
          router.push("/");
          router.refresh();
        })
      }
      className="btn-outline"
    >
      {t("logout")}
    </button>
  );
}
