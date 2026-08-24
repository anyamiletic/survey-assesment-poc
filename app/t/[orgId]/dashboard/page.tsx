import Link from "next/link";

import { Card, Code, PageHeader } from "@/components/ui";

const ORGS = ["org_alpha", "org_beta", "org_gamma"];

export default async function TenantDashboard({
  params,
}: {
  params: Promise<{ orgId: string }>;
}) {
  const { orgId } = await params;

  return (
    <>
      <PageHeader
        title={`Tenant route — ${orgId}`}
        lead="If your routes carry the tenant, every survey response gets tenant attribution for free: both vendors stamp the page URL onto the response, so you parse it at ingestion. No attributes to set, no hidden fields to remember, and it cannot be forgotten on a new survey."
        tests={[
          "Regex URL targeting: /t/[^/]+/dashboard — one rule covering every tenant",
          "Negative targeting: show for all tenants EXCEPT org_gamma",
          "Client-side navigation between tenants — do URL rules re-evaluate?",
          "Confirm the response metadata contains this URL, and that the orgId parsed from it matches the attribute you set",
        ]}
      />

      <Card title="Switch tenant (client-side navigation, no page load)">
        <div className="flex flex-wrap gap-2">
          {ORGS.map((o) => (
            <Link
              key={o}
              href={`/t/${o}/dashboard`}
              className={`rounded border px-3 py-1.5 text-sm ${
                o === orgId
                  ? "border-indigo-600 bg-indigo-50 font-medium dark:bg-indigo-950"
                  : "border-slate-300 dark:border-slate-700"
              }`}
            >
              {o}
            </Link>
          ))}
        </div>
        <p className="mt-4 text-sm text-slate-600 dark:text-slate-400">
          These are <Code>next/link</Code> navigations — no full page load. A
          Formbricks page-view action here only fires because{" "}
          <Code>registerRouteChange()</Code> runs on every pathname change; watch
          the SDK log confirm it. PostHog handles this through{" "}
          <Code>defaults: &quot;2026-05-30&quot;</Code>, which enables
          history-change pageview capture.
        </p>
      </Card>

      <Card
        title="Targeting rules to build"
        hint="Copy these into each dashboard verbatim so the two are comparable."
      >
        <table className="w-full text-left text-sm">
          <tbody className="divide-y divide-slate-100 dark:divide-slate-900">
            <tr>
              <td className="py-2 pr-4 font-medium">All tenants</td>
              <td className="py-2">
                <Code>{"regex: ^/t/[^/]+/dashboard$"}</Code>
              </td>
            </tr>
            <tr>
              <td className="py-2 pr-4 font-medium">One tenant</td>
              <td className="py-2">
                <Code>contains: /t/org_beta/</Code>
              </td>
            </tr>
            <tr>
              <td className="py-2 pr-4 font-medium">All but one</td>
              <td className="py-2">
                <Code>{"regex: ^/t/(?!org_gamma)[^/]+/dashboard$"}</Code> —
                Formbricks also has an explicit notContains
              </td>
            </tr>
            <tr>
              <td className="py-2 pr-4 font-medium">By attribute instead</td>
              <td className="py-2">
                <Code>organizationId = org_beta</Code> (Formbricks contact
                attribute / PostHog person property)
              </td>
            </tr>
          </tbody>
        </table>
        <p className="mt-4 text-sm text-slate-600 dark:text-slate-400">
          Build both the URL rule and the attribute rule for the same survey and
          compare. The URL rule is free and unforgettable; the attribute rule
          reaches tenants whose pages are not tenant-scoped. Most setups want the
          URL as the reporting key and the attribute as the targeting key.
        </p>
      </Card>

      <Card title="A caution worth writing into the PoC notes">
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Anything set from the browser is user-controllable — a curious user can
          open devtools and call{" "}
          <Code>formbricks.setAttributes({"{ plan: 'enterprise' }"})</Code> or{" "}
          <Code>posthog.identify(&apos;someone-else&apos;)</Code>. Neither vendor
          documents identity verification. So: client attributes are targeting
          hints; your own database is the source of truth for anything you report
          on. Prove the join, not the attribute.
        </p>
      </Card>
    </>
  );
}
