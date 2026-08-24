"use client";

import { useEffect, useState } from "react";

import {
  clearSdkLog,
  subscribeSdkLog,
  type SdkLogEntry,
} from "@/lib/sdk-log";

const COLOR: Record<SdkLogEntry["source"], string> = {
  formbricks: "text-emerald-600 dark:text-emerald-400",
  posthog: "text-orange-600 dark:text-orange-400",
  app: "text-slate-500 dark:text-slate-400",
};

export function SdkEventLog() {
  const [entries, setEntries] = useState<SdkLogEntry[]>([]);
  const [open, setOpen] = useState(false);

  useEffect(() => subscribeSdkLog(setEntries), []);

  return (
    <div className="fixed bottom-4 left-4 z-[9999] w-[min(460px,calc(100vw-2rem))] font-mono text-xs">
      <button
        onClick={() => setOpen((o) => !o)}
        className="rounded-t-md border border-slate-300 bg-white px-3 py-1.5 shadow-sm dark:border-slate-700 dark:bg-slate-900"
      >
        SDK log ({entries.length}) {open ? "▾" : "▸"}
      </button>
      {open && (
        <div className="max-h-72 overflow-auto rounded-b-md rounded-tr-md border border-slate-300 bg-white p-2 shadow-lg dark:border-slate-700 dark:bg-slate-900">
          <button
            onClick={clearSdkLog}
            className="mb-2 text-[10px] underline opacity-60"
          >
            clear
          </button>
          {entries.length === 0 && <p className="opacity-50">nothing yet</p>}
          <ul className="space-y-1">
            {entries.map((e) => (
              <li key={e.id} className="leading-tight">
                <span className="opacity-40">{e.at}</span>{" "}
                <span className={COLOR[e.source]}>{e.source}</span>{" "}
                <span>{e.message}</span>
                {e.detail !== undefined && (
                  <span className="opacity-60">
                    {" "}
                    {typeof e.detail === "string"
                      ? e.detail
                      : JSON.stringify(e.detail)}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
