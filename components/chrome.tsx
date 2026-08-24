"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { useIdentity } from "@/components/identity-provider";
import { IDENTITIES } from "@/lib/identity";

const LINKS = [
  { href: "/", label: "Overview" },
  { href: "/triggers/click", label: "Click" },
  { href: "/triggers/async", label: "Async render" },
  { href: "/triggers/code", label: "Code action" },
  { href: "/triggers/state", label: "URL-invisible state" },
  { href: "/triggers/scroll", label: "Scroll / exit" },
  { href: "/t/org_alpha/dashboard", label: "Tenant route" },
  { href: "/styling", label: "Styling" },
];

export function Chrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { identity, setIdentity } = useIdentity();

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-50 border-b border-slate-200 bg-white/85 backdrop-blur dark:border-slate-800 dark:bg-slate-950/85">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-4 gap-y-2 px-6 py-3">
          <span className="text-sm font-semibold tracking-tight">
            Survey PoC
          </span>
          <nav className="flex flex-wrap gap-x-3 gap-y-1 text-sm">
            {LINKS.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className={
                  pathname === l.href
                    ? "font-medium text-slate-900 underline underline-offset-4 dark:text-slate-100"
                    : "text-slate-500 hover:text-slate-900 dark:hover:text-slate-100"
                }
              >
                {l.label}
              </Link>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-2">
            <label
              htmlFor="identity"
              className="text-xs uppercase tracking-wide text-slate-500"
            >
              Signed in as
            </label>
            <select
              id="identity"
              data-survey-id="identity-switcher"
              value={identity.userId}
              onChange={(e) => setIdentity(e.target.value)}
              className="rounded border border-slate-300 bg-white px-2 py-1 text-sm dark:border-slate-700 dark:bg-slate-900"
            >
              {IDENTITIES.map((i) => (
                <option key={i.userId} value={i.userId}>
                  {i.userId} · {i.organizationId} · {i.plan}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="border-t border-slate-100 bg-slate-50 px-6 py-1.5 text-center font-mono text-[11px] text-slate-600 dark:border-slate-900 dark:bg-slate-900 dark:text-slate-400">
          userId=<b>{identity.userId}</b> · organizationId=
          <b>{identity.organizationId}</b> · plan={identity.plan} · role=
          {identity.role}
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-6 py-10">{children}</main>
    </div>
  );
}
