"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import formbricks from "@formbricks/js";
import posthog from "posthog-js";

import { Btn, Card, Code, PageHeader } from "@/components/ui";
import { useIdentity } from "@/components/identity-provider";
import { logSdk } from "@/lib/sdk-log";

const DELAYS = [500, 1500, 3000, 8000];

function fakeFetch<T>(value: T, ms: number): Promise<T> {
  return new Promise((resolve) => setTimeout(() => resolve(value), ms));
}

function AsyncLab() {
  const params = useSearchParams();
  const router = useRouter();
  const { identity } = useIdentity();

  const delay = Number(params.get("delay") ?? 3000);
  const autoload = params.get("autoload") === "1";
  const ephemeral = params.get("ephemeral") === "1";

  const [state, setState] = useState<"idle" | "loading" | "ready" | "gone">(
    "idle",
  );
  const [order, setOrder] = useState<{ id: string; total: number } | null>(null);

  const load = useCallback(async () => {
    setState("loading");
    setOrder(null);
    logSdk("app", `fake API call started (${delay}ms)`);

    const result = await fakeFetch(
      { id: `ord_${Math.random().toString(36).slice(2, 8)}`, total: 129 },
      delay,
    );

    setOrder(result);
    setState("ready");
    logSdk("app", "fake API call resolved — success panel mounted", result);

    // --- ASYNC EVENT TRIGGER --------------------------------------------
    // Fired from the promise resolution, not from the click. This is the shape
    // of every real "did the thing actually succeed" survey trigger: the user
    // clicked a while ago, the server has only just confirmed.
    void formbricks.track("order_completed", {
      hiddenFields: {
        orderId: result.id,
        userId: identity.userId,
        organizationId: identity.organizationId,
      },
    });
    logSdk("formbricks", "track('order_completed') + hiddenFields", result.id);

    posthog.capture("order_completed", {
      orderId: result.id,
      orderTotal: result.total,
      organizationId: identity.organizationId,
    });
    logSdk("posthog", "capture('order_completed')", result.id);

    if (ephemeral) {
      setTimeout(() => {
        setState("gone");
        logSdk("app", "success panel unmounted (ephemeral mode)");
      }, 4000);
    }
  }, [delay, ephemeral, identity]);

  // Autoload: start the fake request on mount (and whenever the delay changes),
  // deferred by a tick so the effect body itself stays free of setState. Keyed
  // so switching identity does not re-fire a stray order_completed event.
  const autoloadKey = autoload ? `${delay}` : null;
  const lastAutoload = useRef<string | null>(null);

  useEffect(() => {
    if (!autoloadKey || lastAutoload.current === autoloadKey) return;
    lastAutoload.current = autoloadKey;
    const t = setTimeout(() => void load(), 0);
    return () => clearTimeout(t);
  }, [autoloadKey, load]);

  const setParam = (k: string, v: string) => {
    const next = new URLSearchParams(params.toString());
    next.set(k, v);
    router.push(`/triggers/async?${next.toString()}`);
  };

  return (
    <>
      <PageHeader
        title="Async render + async trigger"
        lead="In a React app the interesting elements mount after a fetch. A targeting engine that checks the DOM once at page load misses all of them and the survey silently never appears. This page makes that measurable."
        tests={[
          "PostHog 'Selector matches' against an element that appears N ms after load — find the ceiling on N",
          "Formbricks click action on a button that did not exist at page load",
          "An event fired from a promise resolution, used as a survey trigger in both tools",
          "An element that appears and then disappears — does the survey still fire?",
        ]}
      />

      <Card
        title="Controls"
        hint="Delay is in the URL, so you can bookmark a specific test and re-run it identically."
      >
        <div className="flex flex-wrap items-center gap-2">
          {DELAYS.map((d) => (
            <button
              key={d}
              onClick={() => setParam("delay", String(d))}
              className={`rounded border px-3 py-1.5 text-sm ${
                delay === d
                  ? "border-indigo-600 bg-indigo-50 font-medium dark:bg-indigo-950"
                  : "border-slate-300 dark:border-slate-700"
              }`}
            >
              {d} ms
            </button>
          ))}
          <button
            onClick={() => setParam("autoload", autoload ? "0" : "1")}
            className="rounded border border-slate-300 px-3 py-1.5 text-sm dark:border-slate-700"
          >
            autoload: {autoload ? "on" : "off"}
          </button>
          <button
            onClick={() => setParam("ephemeral", ephemeral ? "0" : "1")}
            className="rounded border border-slate-300 px-3 py-1.5 text-sm dark:border-slate-700"
          >
            unmount after 4s: {ephemeral ? "on" : "off"}
          </button>
        </div>
        <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">
          With <Code>autoload=1</Code> the panel mounts {delay} ms after page
          load with zero interaction — that is the pure test of whether a
          &quot;selector exists&quot; condition re-evaluates. Start at 500 ms and
          walk up until the survey stops appearing; that number is your real
          budget.
        </p>
      </Card>

      <Card title="The rig">
        <Btn onClick={load} disabled={state === "loading"} id="place-order">
          {state === "loading" ? `Placing order… (${delay}ms)` : "Place order"}
        </Btn>

        <div className="mt-5">
          {state === "idle" && (
            <p className="text-sm text-slate-500">
              Nothing in the DOM yet. Right now a selector rule for{" "}
              <Code>#async-success-panel</Code> must not match.
            </p>
          )}

          {state === "loading" && (
            <div
              id="async-loading-skeleton"
              data-survey-id="async-loading"
              className="h-24 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800"
            />
          )}

          {state === "ready" && order && (
            /* ---------------------------------------------------------------
             * The element under test. It exists only after the promise resolves.
             * Target it as #async-success-panel (PostHog) or
             * [data-survey-id="async-success"] (Formbricks).
             * ------------------------------------------------------------- */
            <div
              id="async-success-panel"
              data-survey-id="async-success"
              className="rounded-lg border border-emerald-300 bg-emerald-50 p-4 dark:border-emerald-800 dark:bg-emerald-950"
            >
              <p className="font-medium">Order {order.id} confirmed</p>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                Mounted {delay} ms after the request started.
              </p>
              <button
                id="async-rate-order"
                data-survey-id="async-rate-order"
                className="mt-3 rounded border border-emerald-400 px-3 py-1.5 text-sm dark:border-emerald-700"
                onClick={() => logSdk("app", "clicked late-rendered button")}
              >
                Rate this order
              </button>
            </div>
          )}

          {state === "gone" && (
            <p className="text-sm text-amber-600 dark:text-amber-400">
              Panel unmounted. If the survey had not appeared within its window,
              it never will — note whether it appeared before or after this line.
            </p>
          )}
        </div>
      </Card>

      <Card
        title="What each vendor is documented to do here"
        hint="Fill the last column in yourself — that is the entire point of this page."
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 text-xs uppercase text-slate-500 dark:border-slate-800">
              <tr>
                <th className="py-2 pr-4">Mechanism</th>
                <th className="py-2 pr-4">Documented</th>
                <th className="py-2">Observed</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-900">
              <tr>
                <td className="py-2 pr-4">PostHog selector condition</td>
                <td className="py-2 pr-4">
                  &quot;exists <em>or appears</em>&quot; — implies re-evaluation,
                  timing unspecified
                </td>
                <td className="py-2 text-slate-400">…</td>
              </tr>
              <tr>
                <td className="py-2 pr-4">Formbricks element-present</td>
                <td className="py-2 pr-4">
                  not supported — no action fires on existence alone
                </td>
                <td className="py-2 text-slate-400">…</td>
              </tr>
              <tr>
                <td className="py-2 pr-4">Formbricks click on late element</td>
                <td className="py-2 pr-4">
                  delegated listener, should work regardless of mount time
                </td>
                <td className="py-2 text-slate-400">…</td>
              </tr>
              <tr>
                <td className="py-2 pr-4">Event from promise resolution</td>
                <td className="py-2 pr-4">
                  supported by both (<Code>track</Code> / <Code>capture</Code>)
                </td>
                <td className="py-2 text-slate-400">…</td>
              </tr>
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}

export default function Page() {
  return (
    <Suspense fallback={null}>
      <AsyncLab />
    </Suspense>
  );
}
