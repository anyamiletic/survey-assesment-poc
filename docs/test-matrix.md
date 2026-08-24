# Test matrix

Fill in the two "observed" columns. Empty cells are the deliverable — a row you
did not run is a question you have not answered, and it is better to say so than
to infer it from the docs.

Legend: ✅ works · ⚠️ works with a caveat · ❌ does not work · — not applicable ·
`?` documented but unverified

---

## Requirement 1 — control without a redeploy

| # | Test | Page | Formbricks | PostHog |
|---|---|---|---|---|
| 1.1 | Create and publish a survey, see it appear | any | | |
| 1.2 | Pause it, confirm it disappears | any | | |
| 1.3 | Move it to a different page, no deploy | click → async | | |
| 1.4 | Change placement (corner → centre) | any | | |
| 1.5 | Rewrite questions and add a branch | any | | |
| 1.6 | Change audience to one tenant | tenant | | |
| 1.7 | Time from save to visible in browser | any | _____ s | _____ s |
| 1.8 | A PM does 1.1–1.6 unaided, no engineer present | any | | |
| 1.9 | Where the PM got stuck | any | | |

---

## Requirement 2 — triggers

| # | Trigger | Page | Formbricks | PostHog |
|---|---|---|---|---|
| 2.1 | Page view, URL contains | click | | |
| 2.2 | Page view, URL regex across tenants | tenant | | |
| 2.3 | Negative URL rule (all but one tenant) | tenant | | |
| 2.4 | Click by CSS selector / id | click | | |
| 2.5 | Click by inner text | click | | ❌ no text matcher |
| 2.6 | Click by selector **and** text | click | | — |
| 2.7 | Click on a hashed CSS-module class, then rebuild | click | | |
| 2.8 | Element present as a *condition* | state | ❌ not supported | |
| 2.9 | 50% scroll | scroll | | ❌ no equivalent |
| 2.10 | Exit intent | scroll | | ❌ no equivalent |
| 2.11 | Custom event (`checkout_completed`) | code | | |
| 2.12 | Autocapture event with no instrumentation (`$rageclick`) | any | ❌ | |
| 2.13 | Person / contact attribute targeting | any | | |
| 2.14 | Wait period between surveys | any | | |
| 2.15 | Device type targeting | scroll | | |

---

## Requirement 2b — async triggers

The rows that matter most in a React app.

| # | Test | Page | Formbricks | PostHog |
|---|---|---|---|---|
| 2b.1 | Element mounts 500 ms after load, selector condition | `/triggers/async?autoload=1&delay=500` | — | |
| 2b.2 | …1500 ms | `delay=1500` | — | |
| 2b.3 | …3000 ms | `delay=3000` | — | |
| 2b.4 | …8000 ms | `delay=8000` | — | |
| 2b.5 | **Delay at which it stops working** | | — | _____ ms |
| 2b.6 | Element mounts, then unmounts after 4 s | `&ephemeral=1` | — | |
| 2b.7 | Click on a button that did not exist at page load | async | | |
| 2b.8 | Event fired from a promise resolution (`order_completed`) | async | | |
| 2b.9 | SPA route change fires a page-view trigger | tenant | | |
| 2b.10 | Tab switch (no URL change) | state | | |
| 2b.11 | Modal open (no URL change, no fetch) | state | | |
| 2b.12 | Route change **then** DOM change | state | | |

**2b.9 is a silent failure mode.** If `registerRouteChange()` is missing or
mis-wired, a PM builds a page-view trigger, it never fires, and there is nothing
in any UI to explain why. Confirm it in the SDK log, not by inference.

---

## Requirement 3 — styling

| # | Test | Page | Formbricks | PostHog |
|---|---|---|---|---|
| 3.1 | Brand colour, radius, fonts match the design system | styling | | |
| 3.2 | Survey follows app dark mode | styling | | |
| 3.3 | Arbitrary CSS on an undocumented element | styling | | ❌ shadow DOM |
| 3.4 | Survey renders above your modal (z-index) | state | | |
| 3.5 | Per-survey style override in the UI | styling | | |
| 3.6 | Vendor branding removable | styling | | |
| 3.7 | **Design review verdict** | styling | pass / fail | pass / fail |
| 3.8 | Custom rendering escape hatch | styling | — | API type: |
| 3.9 | Inline placement inside a card | code | | `displaySurvey` inline: |

Row 3.7 is the single highest-information cell in this document. Screenshot both
surveys in your own app, in light and dark, and put them in front of whoever owns
the design system before you argue about anything else.

---

## Requirement 4 — `{userId, organizationId}` on a response

| # | Test | Formbricks | PostHog |
|---|---|---|---|
| 4.1 | `userId` on the response | | |
| 4.2 | `organizationId` as an attribute / person property | | |
| 4.3 | `organizationId` on the survey event itself | hidden field: | super property: |
| 4.4 | Page URL captured in response metadata | | |
| 4.5 | `organizationId` parsed from `/t/{orgId}/…` matches the attribute | | |
| 4.6 | Switch identity mid-session — new response attributed correctly | | |
| 4.7 | Two users in the same org resolve to one org, two contacts | | |
| 4.8 | No PII (email, name) sent to the vendor | | |

Row 4.6 catches the `logout()` / `reset()` bug. Row 4.5 is what makes tenant
attribution free and unforgettable — if it holds, you do not need PMs to remember
anything per survey.

---

## Operational findings

| Question | Formbricks | PostHog |
|---|---|---|
| Feature gated behind a paid tier that blocked a test | | |
| Anything broken by an ad blocker | | |
| CSP additions actually required | | |
| Browser floor acceptable for our traffic | Chrome 111+ / Safari 16.4+ | |
| Response volume burned during the PoC itself | | |
| Cost at our projected monthly response volume | | |
| Data residency / DPA acceptable for our tenants | Frankfurt | |

---

## Verdict

Three sentences, written after the matrix is full, not before:

1. Which tool we would ship, and the single reason.
2. The failure we are accepting by choosing it.
3. What we would have to build ourselves to compensate.
