"use client";

import { useEffect, useState } from "react";

import { Card, Code, PageHeader } from "@/components/ui";
import { logSdk } from "@/lib/sdk-log";

export default function ScrollAndExit() {
  const [pct, setPct] = useState(0);
  const [exited, setExited] = useState(0);

  useEffect(() => {
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setPct(max > 0 ? Math.round((window.scrollY / max) * 100) : 0);
    };
    const onLeave = (e: MouseEvent) => {
      if (e.clientY <= 0) {
        setExited((n) => n + 1);
        logSdk("app", "exit intent — pointer left through the top of the viewport");
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("mouseleave", onLeave);
    onScroll();
    return () => {
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("mouseleave", onLeave);
    };
  }, []);

  return (
    <>
      <div className="sticky top-28 z-40 mb-6 rounded border border-slate-200 bg-white/90 px-3 py-2 font-mono text-xs backdrop-blur dark:border-slate-800 dark:bg-slate-950/90">
        scroll depth: <b>{pct}%</b> · exit-intent fired: <b>{exited}×</b>
      </div>

      <PageHeader
        title="Scroll depth & exit intent"
        lead="Two of Formbricks' four no-code actions. Neither has a PostHog display-condition equivalent, so on PostHog you would build them from autocapture or a custom event."
        tests={[
          "Formbricks: 50% scroll action fires once past the halfway marker",
          "Formbricks: exit intent fires when the pointer leaves through the top of the viewport",
          "Confirm neither fires twice per page view",
          "Confirm the scroll action still works after a client-side navigation onto this page",
        ]}
      />

      <Card
        title="How to run this"
        hint="Scroll slowly. The counter above is computed by this page independently of either SDK, so you can tell 'the action did not fire' from 'I never actually reached 50%'."
      >
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Formbricks scroll action has no configurable threshold — it is fixed at
          50%. If you need 80%, that is a code action with a scroll listener of
          your own. PostHog: capture a <Code>scrolled_deep</Code> event and use a{" "}
          <Code>User sends events</Code> trigger.
        </p>
      </Card>

      {Array.from({ length: 9 }).map((_, i) => (
        <section
          key={i}
          className="mb-6 rounded-lg border border-slate-200 p-6 dark:border-slate-800"
        >
          <h3 className="font-medium">Filler section {i + 1}</h3>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            {i === 4
              ? "≈50% marker — the Formbricks scroll action should fire around here."
              : "Content to make the page long enough for scroll-depth testing."}
          </p>
        </section>
      ))}

      <Card title="Exit intent">
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Move the pointer up out of the browser viewport. Desktop only — there
          is no exit intent on touch devices, so any survey relying on it simply
          never reaches mobile users. Worth stating explicitly before a PM builds
          their retention survey on it.
        </p>
      </Card>
    </>
  );
}
