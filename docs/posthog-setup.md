# PostHog — dashboard configuration

Done in the PostHog Cloud UI. Nothing here needs a redeploy of the PoC app.

Free tier covers 1,500 survey responses/month, which is more than enough. See
`docs/accounts.md` for the one paid gate that matters (group analytics) and why
this PoC is built so you do not need it.

---

## 0. Connect

Project settings → **Project API key** (`phc_…`) → `NEXT_PUBLIC_POSTHOG_KEY`.
Region host → `NEXT_PUBLIC_POSTHOG_HOST` (`https://eu.i.posthog.com` or
`https://us.i.posthog.com`).

Confirm in the SDK log that `posthog init complete` appears with a distinct ID.
Then confirm events arrive: Activity → live events should show `$pageview` and
`$autocapture` as you click around.

If nothing arrives, an ad blocker is probably eating it. Uncomment the rewrites
block in `next.config.ts` and set `NEXT_PUBLIC_POSTHOG_HOST=/ingest` — this is
the reverse-proxy setup you would ship anyway, and it is worth confirming survey
delivery works through it, because a blocked survey looks exactly like a survey
that did not match.

---

## 1. Display conditions to exercise

Survey → **Display conditions**. All conditions must be satisfied simultaneously.

| Condition | Value to use | Page | Tests |
|---|---|---|---|
| URL — contains | `/triggers/click` | click | baseline |
| URL — regex | `^https?://[^/]+/t/[^/]+/dashboard$` | tenant | one rule for every tenant |
| Selector matches | `#publish-listing` | click | element presence, static |
| Selector matches | `#async-success-panel` | async | **the async test** — element mounts after a fetch |
| Selector matches | `#tab-billing-panel` | state | URL-invisible state, the thing Formbricks cannot reach |
| Selector matches | `#upgrade-modal` | state | re-evaluation on a DOM change with no navigation |
| Person properties | `organizationId = org_beta` | any | tenant targeting via identify() |
| Person properties | `plan = enterprise` | any | attribute targeting |
| User sends events | `order_completed` | async | **async event trigger** |
| User sends events | `checkout_completed` | code | custom event trigger |
| User sends events | `$rageclick` | any | autocapture — a trigger with zero instrumentation |
| Wait period | 1 day | any | confirm it suppresses a second survey |
| Device type | Desktop | scroll | exit-intent surveys never reach mobile |

Selector format note: PostHog accepts a **class or an id only** (`.foo` / `#foo`),
not arbitrary CSS selectors. That is why every hook in this app carries both a
`data-survey-*` attribute (for Formbricks) and an `id` (for PostHog).

---

## 2. The async test, precisely

This is the one that decides whether "Selector matches" is usable in a React app.

1. Create a survey with the single condition `Selector matches: #async-success-panel`.
2. Open `/triggers/async?autoload=1&delay=500`. The panel mounts 500 ms after
   page load with no interaction.
3. Note whether the survey appears, and how long after.
4. Repeat at `delay=1500`, `delay=3000`, `delay=8000`.
5. Then `?autoload=1&delay=3000&ephemeral=1` — the panel unmounts after 4 s.
   Does the survey still fire? Does it disappear with the panel?

PostHog documents the condition as "exists **or appears** on the page", which
implies re-evaluation but specifies no window. The delay at which it stops
working is your real budget, and it is worth comparing against how long your
slowest real screen takes to render. Write down the number.

Also test the same survey with `autoload=0` — clicking **Place order** — to
separate "re-evaluates on DOM mutation" from "re-evaluates on user interaction".
They are different mechanisms and the distinction matters for surveys that must
fire without the user doing anything.

---

## 3. Survey types

| Type | Where to see it | Styling ceiling |
|---|---|---|
| **Popover** | any page | shadow DOM; appearance tokens only |
| **API** | `/styling` | none — your components (`components/posthog-api-survey.tsx`) |
| **Feedback button** | any page | tab or button widget, appearance tokens |
| **Hosted** | external link | full page, anonymous by default |

Build the *same* survey as both Popover and API. The popover screenshot is what
you put in front of design; the API version is what you show them if the popover
fails review.

For the API survey to appear on `/styling`, give it a display condition matching
that URL and set its type to **API**. The component calls
`getActiveMatchingSurveys()` and picks the first survey of type `api`.

Also try `displaySurvey()` on `/triggers/code` with a real survey ID:

- `displayType: 'popover'`, `position: 'next_to_trigger'`, `selector: '#displaysurvey-anchor'`
- `displayType: 'inline'`, `selector: '#displaysurvey-inline'`

Inline mode renders PostHog's own widget into a container you choose — the answer
to "some surveys must sit inside a card, not float in a corner" without giving up
their rendering entirely.

---

## 4. Requirement 4 — `{userId, organizationId}`

The app sets it three ways on purpose, because they do not reach the same places:

| Channel | Call | Targetable | On the `survey sent` event | On the webhook |
|---|---|---|---|---|
| Person properties | `identify(userId, {organizationId, …})` | ✅ Person properties | via person | ✅ documented |
| Group analytics | `group('organization', orgId, …)` | ✅ Group properties | via group | ⚠️ **not documented** |
| Super properties | `register({organizationId, …})` | ❌ | ✅ directly on the event | ✅ (it is an event property) |

Group analytics is a **paid add-on**, and once enabled, billing applies to all
identified events in the project — not only grouped ones. And the survey
destination payload documents person properties but not group properties, so
**do not let `organizationId` live only in a group.** The provider sets it as a
person property and a super property as well; that redundancy is deliberate.

Verification steps:

1. Submit a survey as `usr_alpha_001 / org_alpha`.
2. Survey → Responses: confirm the person is `usr_alpha_001`.
3. Activity → find the `survey sent` event → confirm `organizationId: org_alpha`
   is on the event itself, not just on the person.
4. Switch to `usr_beta_001 / org_beta`, submit again, confirm the second response
   is a different person and did not inherit the first org.

Step 4 is the one people skip. `posthog.reset()` on identity switch is what makes
it pass.

---

## 5. Things to write down while you are in here

- Whether a PM could find "Selector matches" and understand what to type in it.
- The async delay at which the selector condition stopped working.
- Whether the popover survived design review, with the screenshot attached.
- Whether the wait period behaved as expected across two surveys.
- Whether autocapture-based triggers (`$rageclick`, `$autocapture` filtered to an
  element) actually fire — that is the capability Formbricks does not have, and
  it is worth confirming rather than assuming.
