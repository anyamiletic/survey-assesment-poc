import Link from "next/link";

import { Card, Code, PageHeader } from "@/components/ui";

const PAGES = [
  {
    href: "/triggers/click",
    title: "Click triggers",
    what: "Buttons with stable data-survey-* hooks, hashed CSS-module-style classes, and distinct inner text. Tests Formbricks click actions (selector / inner text / both) and PostHog autocapture-event triggers.",
  },
  {
    href: "/triggers/async",
    title: "Async render + async trigger",
    what: "A panel that mounts only after a fake API call, with a configurable delay. This is the test that decides whether element targeting actually works in your app. Also fires an event from a promise resolution.",
  },
  {
    href: "/triggers/code",
    title: "Code action / custom event",
    what: "formbricks.track() with hidden fields and posthog.capture() with properties — the escape hatch for anything the no-code actions cannot express.",
  },
  {
    href: "/triggers/state",
    title: "URL-invisible state",
    what: "Tabs and a modal that change what is on screen without changing the route. The known Formbricks gap; PostHog's 'Selector matches' should reach it.",
  },
  {
    href: "/triggers/scroll",
    title: "Scroll depth + exit intent",
    what: "A long page for the 50% scroll action, and a mouse-leave target for exit intent.",
  },
  {
    href: "/t/org_alpha/dashboard",
    title: "Tenant-scoped route",
    what: "URL of the form /t/{organizationId}/… so you can test regex URL targeting and free tenant attribution from the response's page-URL metadata.",
  },
  {
    href: "/styling",
    title: "Custom styling",
    what: "Formbricks styled through #fbjs from your own stylesheet, versus PostHog's shadow-DOM appearance tokens and its API / inline survey types.",
  },
];

export default function Home() {
  return (
    <>
      <PageHeader
        title="Formbricks + PostHog survey PoC"
        lead="Every page here is a rig for one specific claim in the survey-tool evaluation. Configure the surveys in each vendor's dashboard, then walk the pages and record what actually happened."
        tests={[
          "Create, activate, deactivate, retarget and restyle a survey with no redeploy",
          "Exercise every trigger type each vendor offers, including ones that fire after async work",
          "Style the survey to the design system",
          "Get {userId, organizationId} onto a submitted response",
        ]}
      />

      <Card
        title="Before you start"
        hint="Both SDKs are wired but inert until you fill in .env.local. Check the SDK log in the bottom-left corner — it should show 'setup complete' and 'init complete'."
      >
        <ul className="space-y-2 text-sm">
          <li>
            Formbricks: <Code>NEXT_PUBLIC_FORMBRICKS_WORKSPACE_ID</Code> +{" "}
            <Code>NEXT_PUBLIC_FORMBRICKS_APP_URL</Code>
          </li>
          <li>
            PostHog: <Code>NEXT_PUBLIC_POSTHOG_KEY</Code> +{" "}
            <Code>NEXT_PUBLIC_POSTHOG_HOST</Code>
          </li>
          <li>
            Config changes in either dashboard take up to{" "}
            <strong>1 minute</strong> to reach the browser (Formbricks documents
            server-side caching). Hard-reload before concluding a trigger is
            broken.
          </li>
        </ul>
      </Card>

      <Card
        title="The identity switcher"
        hint="Top-right dropdown. Changing it calls formbricks.logout() + setUserId() + setAttributes(), and posthog.reset() + identify() + group() + register()."
      >
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Four fake users across three organizations, two of them in the same
          org. Use it to prove that a response is attributable to{" "}
          <Code>{"{userId, organizationId}"}</Code> and that switching identity
          does not bleed one contact&apos;s answers into another&apos;s.
        </p>
      </Card>

      <h2 className="mb-4 mt-10 text-sm font-semibold uppercase tracking-wide text-slate-500">
        Test pages
      </h2>
      <ul className="space-y-3">
        {PAGES.map((p) => (
          <li
            key={p.href}
            className="rounded-lg border border-slate-200 p-4 dark:border-slate-800"
          >
            <Link
              href={p.href}
              className="font-medium underline underline-offset-4"
            >
              {p.title}
            </Link>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              {p.what}
            </p>
          </li>
        ))}
      </ul>
    </>
  );
}
