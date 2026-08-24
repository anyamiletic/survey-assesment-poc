"use client";

import { useState } from "react";
import Link from "next/link";

import { Btn, Card, Code, PageHeader } from "@/components/ui";
import { logSdk } from "@/lib/sdk-log";

const TABS = ["overview", "members", "billing"] as const;
type Tab = (typeof TABS)[number];

export default function UrlInvisibleState() {
  const [tab, setTab] = useState<Tab>("overview");
  const [modal, setModal] = useState(false);
  const [drawer, setDrawer] = useState(false);

  return (
    <>
      <PageHeader
        title="URL-invisible state"
        lead="Tabs, modals and drawers change what is on screen without changing the route. URL rules cannot reach any of them. This is the single clearest architectural difference between the two tools."
        tests={[
          "PostHog 'Selector matches' on #tab-billing-panel — should reach state a URL rule cannot",
          "Formbricks: confirm it genuinely cannot target this, and that the click-action workaround is acceptable",
          "Modal open/close — does the selector condition re-evaluate, or only on load?",
          "Combined: navigate here client-side, then open the drawer (route change + DOM change)",
        ]}
      />

      <Card
        title="A. Tabs — same URL, different content"
        hint="Switch tabs and watch the URL bar: it never changes. Only the DOM does."
      >
        <div className="flex gap-1 border-b border-slate-200 dark:border-slate-800">
          {TABS.map((t) => (
            <button
              key={t}
              id={`tab-${t}`}
              data-survey-id={`tab-${t}`}
              onClick={() => {
                setTab(t);
                logSdk("app", `tab → ${t} (URL unchanged)`);
              }}
              className={`px-4 py-2 text-sm ${
                tab === t
                  ? "border-b-2 border-indigo-600 font-medium"
                  : "text-slate-500"
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        <div className="mt-4">
          {tab === "overview" && (
            <div id="tab-overview-panel" data-survey-id="panel-overview">
              <p className="text-sm">Overview panel content.</p>
            </div>
          )}
          {tab === "members" && (
            <div id="tab-members-panel" data-survey-id="panel-members">
              <p className="text-sm">Members panel content.</p>
            </div>
          )}
          {tab === "billing" && (
            <div
              id="tab-billing-panel"
              data-survey-id="panel-billing"
              className="rounded border border-indigo-200 bg-indigo-50 p-3 dark:border-indigo-900 dark:bg-indigo-950"
            >
              <p className="text-sm font-medium">Billing panel</p>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                Target <Code>#tab-billing-panel</Code> in PostHog. If the survey
                appears only when this tab is open, requirement 1 is genuinely
                met for URL-invisible state.
              </p>
            </div>
          )}
        </div>
      </Card>

      <Card
        title="B. Modal"
        hint="Mounts and unmounts on demand. Tests re-evaluation on a DOM change with no navigation and no fetch."
      >
        <Btn onClick={() => setModal(true)} id="open-upgrade-modal">
          Open upgrade modal
        </Btn>
        {modal && (
          <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-slate-900/40 p-4">
            <div
              id="upgrade-modal"
              data-survey-id="upgrade-modal"
              className="w-full max-w-sm rounded-lg bg-white p-6 shadow-xl dark:bg-slate-900"
            >
              <h3 className="font-semibold">Upgrade your plan</h3>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                Selector target: <Code>#upgrade-modal</Code>
              </p>
              <div className="mt-4 flex gap-2">
                <Btn onClick={() => setModal(false)}>Close</Btn>
              </div>
            </div>
          </div>
        )}
        <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">
          Watch the z-index interaction too: a survey popover that renders behind
          your modal is a bug you want to find now, not in production. PostHog
          exposes <Code>zIndex</Code> in survey appearance; Formbricks you fix in{" "}
          <Code>app/formbricks-overrides.css</Code>.
        </p>
      </Card>

      <Card
        title="C. Drawer, after a client-side navigation"
        hint="Arrive here from another page via the nav (no full page load), then open the drawer. This combines the SPA route-change test with the DOM-change test."
      >
        <div className="flex flex-wrap gap-2">
          <Link
            href="/triggers/click"
            className="rounded border border-slate-300 px-3 py-1.5 text-sm dark:border-slate-700"
          >
            1. go to Click page
          </Link>
          <span className="self-center text-sm text-slate-500">
            then come back via the nav, then →
          </span>
          <Btn onClick={() => setDrawer((d) => !d)} id="toggle-drawer">
            {drawer ? "Close" : "Open"} drawer
          </Btn>
        </div>
        {drawer && (
          <div
            id="settings-drawer"
            data-survey-id="settings-drawer"
            className="mt-4 rounded border border-slate-300 p-4 dark:border-slate-700"
          >
            <p className="text-sm">
              Drawer open. If a Formbricks page-view action for this route did not
              fire on the client-side navigation,{" "}
              <Code>registerRouteChange()</Code> is not wired correctly — check
              the SDK log.
            </p>
          </div>
        )}
      </Card>
    </>
  );
}
