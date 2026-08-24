import type { ReactNode } from "react";

export function PageHeader({
  title,
  lead,
  tests,
}: {
  title: string;
  lead: string;
  tests: string[];
}) {
  return (
    <header className="mb-8">
      <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      <p className="mt-2 text-slate-600 dark:text-slate-400">{lead}</p>
      <ul className="mt-4 space-y-1 text-sm">
        {tests.map((t) => (
          <li key={t} className="flex gap-2">
            <span className="text-slate-400">▸</span>
            <span>{t}</span>
          </li>
        ))}
      </ul>
    </header>
  );
}

export function Card({
  title,
  children,
  hint,
}: {
  title: string;
  children: ReactNode;
  hint?: string;
}) {
  return (
    <section className="mb-6 rounded-lg border border-slate-200 p-5 dark:border-slate-800">
      <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
        {title}
      </h2>
      {hint && (
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{hint}</p>
      )}
      <div className="mt-4">{children}</div>
    </section>
  );
}

export function Code({ children }: { children: ReactNode }) {
  return (
    <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[13px] dark:bg-slate-800">
      {children}
    </code>
  );
}

export function Btn({
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...props}
      className={
        "rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-indigo-500 disabled:opacity-40 " +
        (props.className ?? "")
      }
    >
      {children}
    </button>
  );
}
