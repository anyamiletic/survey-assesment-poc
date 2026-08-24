# Formbricks + PostHog survey PoC

A Next.js app whose only job is to make four claims testable:

1. **A PM can create, activate, deactivate, retarget and restyle a survey with no
   redeploy** — after one initial engineering setup.
2. **Every trigger type works, including the ones that fire after async work** —
   an element that mounts after a fetch, an event raised from a promise, a client-side
   route change, a modal that never changes the URL.
3. **The survey can be styled to the design system.**
4. **A submitted response can be tied to `{userId, organizationId}`.**

Everything in `app/` is a rig for one of those. Nothing here is production code;
the value is in what you write down after running it.

---

## What is already wired

| Concern | Where | Notes |
|---|---|---|
| PostHog boot | `instrumentation-client.ts` | `defaults: "2026-05-30"` — enables SPA-aware pageview capture |
| PostHog identity | `components/posthog-provider.tsx` | `identify` + `group` + `register`, reset on switch |
| Formbricks boot | `components/formbricks-provider.tsx` | `setup()`, then `setUserId` + `setAttributes` |
| SPA route changes | same file | `registerRouteChange()` on every pathname/query change |
| Fake multi-tenant auth | `components/identity-provider.tsx`, `lib/identity.ts` | 4 users across 3 orgs, switcher in the header |
| Formbricks styling | `app/formbricks-overrides.css` | scoped to `#fbjs` |
| Custom PostHog widget | `components/posthog-api-survey.tsx` | API-type survey rendered by your own components |
| CSP allowlist | `next.config.ts` | production only; both vendors load their payload at runtime |
| Visible SDK log | bottom-left of every page | so you can tell "not configured" from "didn't fire" |

Targeting hooks: every element a survey might point at carries a
**`data-survey-*`** attribute *and* an `id`. Both are needed —
Formbricks takes any CSS selector, PostHog's "Selector matches" accepts only a
class or an id.

---

## Setup

Prerequisites: Node 20+, two free-trial accounts, and about fifteen minutes. Both
tools are used as managed cloud products — no infrastructure to run.

```bash
npm install
cp .env.local.example .env.local
# fill in the four values, then
npm run dev          # http://localhost:3000
```

The four values:

| Variable | Where it comes from |
|---|---|
| `NEXT_PUBLIC_FORMBRICKS_WORKSPACE_ID` | app.formbricks.com → Settings → Website & App Connection |
| `NEXT_PUBLIC_FORMBRICKS_APP_URL` | `https://app.formbricks.com` |
| `NEXT_PUBLIC_POSTHOG_KEY` | PostHog → Project settings → Project API key (`phc_…`) |
| `NEXT_PUBLIC_POSTHOG_HOST` | `https://eu.i.posthog.com` or `https://us.i.posthog.com` |

`docs/accounts.md` covers what to sign up for, the two plan gates that will
silently break tests if you miss them, and the ~$74 total.

Open <http://localhost:3000> and check the SDK log in the bottom-left corner. You
want to see `formbricks setup complete` and `posthog init complete` before doing
anything else.

### One-time setup that is not in this repo

Two things you should do in the real app but that a PoC can skip, so note them
rather than build them:

- **A webhook receiver** with signature verification on the raw body, idempotent
  on response ID. Both vendors sign with HMAC-SHA256. Treat delivery as
  at-least-once and add a reconciliation pull; Formbricks' retry semantics are
  undocumented, so test them before you depend on them.
- **Tenant extraction at ingestion.** Both vendors stamp the page URL onto every
  response. If your routes look like `/t/{organizationId}/…` — as
  `app/t/[orgId]/dashboard` does here — you get tenant attribution for free by
  parsing that URL server-side, with nothing for a PM to remember per survey.

---

## The five-minute smoke test

Before the real matrix, prove the pipe works end to end:

1. In Formbricks, create a one-question survey, trigger **Page view** with URL
   contains `/triggers/click`, and publish it.
2. Wait 60 seconds (server-side cache), reload <http://localhost:3000/triggers/click>.
3. Survey appears → answer it → find the response in the Formbricks dashboard
   with `userId = usr_alpha_001` and attribute `organizationId = org_alpha`.
4. In the Formbricks UI, **pause** the survey. Wait 60 seconds, reload. It is
   gone — with no deploy. That is requirement 1, demonstrated in four steps.

Repeat with a PostHog survey targeting the same URL.

---

## Then run the matrix

`docs/test-matrix.md` is the actual deliverable: one row per test, a column for
each vendor, and a blank column you fill in. Dashboard-side configuration for
every row is in `docs/formbricks-setup.md` and `docs/posthog-setup.md`.

The four tests that will decide the evaluation, if you only have time for four:

| Test | Page | What it settles |
|---|---|---|
| Design review of both surveys side by side | `/styling` | Whether PostHog's shadow-DOM popover is acceptable. If it is, PostHog is nearly free and better at no-code targeting. If not, this decides it alone. |
| A PM, unaided, builds and moves a survey | any | Requirement 1 in practice rather than on paper. Watch where they get stuck — that is your ongoing support cost. |
| Async render at increasing delays | `/triggers/async` | Whether element targeting works in a React app or only appears to. PostHog's "exists **or appears**" is undocumented on timing. |
| `{userId, organizationId}` on a real response | `/t/org_alpha/dashboard` | Requirement 4, via all three channels at once — attribute, event property, and page URL. |

---

## Known asymmetries you are testing, not discovering

Write these down before you start so you are not surprised into over-weighting one:

- **Formbricks has no element-present condition.** All four no-code actions need
  an interaction. It compensates with the strongest URL regex support and
  inner-text click matching. Where it genuinely cannot reach is URL-invisible
  state — see `/triggers/state`.
- **PostHog surveys cannot be custom-styled.** Shadow DOM, no `customCss` field
  on `SurveyAppearance`; you get colours, font, radius, padding, z-index and
  position. The way around it is the **API survey type**, where PostHog keeps
  targeting and results and you own the rendering — implemented in
  `components/posthog-api-survey.tsx`.
- **Hashed class names break PM-authored selectors silently.** `/triggers/click`
  has a CSS-Module button specifically so you can watch this happen. The fix is
  the `data-survey-*` convention, shipped once.
- **Client-set attributes are user-controllable.** Neither vendor documents
  identity verification. Attributes are targeting hints; your own database is
  the reporting source of truth.

---

## Layout

```
app/
  layout.tsx                    providers, Suspense boundary, CSS imports
  formbricks-overrides.css      requirement 3, Formbricks side
  page.tsx                      overview + links
  triggers/click/               selector vs inner text vs hashed class
  triggers/async/               async render + async event, adjustable delay
  triggers/code/                track()/capture(), hidden fields, displaySurvey()
  triggers/state/               tabs, modal, drawer — URL never changes
  triggers/scroll/              50% scroll + exit intent
  t/[orgId]/dashboard/          tenant-scoped route for URL targeting
  styling/                      side-by-side styling comparison
components/                     providers, chrome, custom PostHog widget
lib/                            fake identity, in-page SDK log
docs/
  accounts.md                   sign-up, plan gates, cost
  formbricks-setup.md           click-by-click dashboard config
  posthog-setup.md              click-by-click dashboard config
  test-matrix.md                the actual deliverable — fill it in
```
