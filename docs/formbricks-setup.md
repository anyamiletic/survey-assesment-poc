# Formbricks — dashboard configuration

Everything here is done in the Formbricks Cloud UI at <https://app.formbricks.com>.
None of it requires a redeploy of the PoC app. That is the point: after
`.env.local` is filled in, the only code changes in this document are the ones
explicitly flagged as such.

**Before you start:** contact identification and attribute-based targeting —
`setUserId` and `setAttributes`, i.e. the whole `{userId, organizationId}` half of
this PoC — are gated behind Pro. Start the trial first. Without it those calls
silently do nothing and you will wrongly conclude the product cannot do
requirement 4. See `docs/accounts.md`.

**Propagation:** up to 60 seconds for any change to actions, surveys or
workspace settings. Hard-reload after waiting. Do not call a trigger broken
before then.

---

## 0. Connect the app

Settings → **Website & App Connection**. Copy the workspace ID into
`NEXT_PUBLIC_FORMBRICKS_WORKSPACE_ID` and leave
`NEXT_PUBLIC_FORMBRICKS_APP_URL=https://app.formbricks.com`. The setup panel
flips to "connected" once the PoC app has loaded once with the right values.

If it stays grey, check the browser console for a CORS or 404 on
`app.formbricks.com` — that is almost always a wrong or stale workspace ID
rather than anything to do with your app.

---

## 1. Actions to create

Actions → **Add action**. Create all of these up front; then each test is just
attaching a survey to one.

### No-code · Click

| Name | Type | Configuration | Tests |
|---|---|---|---|
| `Publish clicked (selector)` | Click → CSS Selector | `[data-survey-id="publish-listing"]` | the stable-hook convention |
| `Callback clicked (text)` | Click → Inner Text | `Request a callback` | text matching, refactor-proof |
| `Billing save (both)` | Click → both | selector `[data-survey-region="billing"] button` + inner text `Save changes` | disambiguating duplicate labels |
| `Archive clicked (hashed)` | Click → CSS Selector | paste the hashed class you see in devtools, e.g. `.click_publishButton__x7f2a` | **run this one deliberately**, then `npm run build` and watch it die silently |
| `Rate order clicked (late)` | Click → CSS Selector | `[data-survey-id="async-rate-order"]` | a button that did not exist at page load |

### No-code · Page view

| Name | URL filter | Tests |
|---|---|---|
| `Any tenant dashboard` | matchesRegex → `^/t/[^/]+/dashboard$` | regex targeting across tenants |
| `Not gamma` | matchesRegex → `^/t/(?!org_gamma)[^/]+/dashboard$` (or notContains `/t/org_gamma/`) | negative targeting |
| `Async page` | contains → `/triggers/async` | baseline for the async tests |

### No-code · Exit intent, 50% scroll

| Name | URL filter |
|---|---|
| `Exit intent` | contains `/triggers/scroll` |
| `Scrolled half` | contains `/triggers/scroll` |

Note the scroll threshold is fixed at 50%. If a PM wants 80%, that is a code
action — i.e. an engineering ticket, i.e. a hole in requirement 1. Worth
recording.

### Code actions

Create these with the exact keys the app already fires:

| Key | Fired from |
|---|---|
| `order_completed` | `/triggers/async`, from the promise resolution |
| `checkout_completed` | `/triggers/code`, editable field |
| `open_styling_survey` | `/styling` |

---

## 2. Surveys to build

Build **one real survey**, not "Test Survey 1" — 4–6 questions with at least one
branch, so conditional logic gets exercised honestly. Duplicate it for each test
rather than building six different ones; you want the variable to be the
targeting, not the content.

Per survey, the settings that matter:

- **Survey type:** App survey (not Link survey).
- **When to ask:** the action from the table above.
- **Who to ask:** start with everyone; then add
  `organizationId` = `org_beta` to test attribute targeting.
- **Recontact options:** for testing, set "Show multiple times" — otherwise you
  see each survey exactly once per contact and burn identities fast.
- **Placement:** per-survey override, bottom-right / centre / etc. Change it
  mid-test and confirm the change lands without a deploy.

### Hidden fields

Survey editor → Hidden Fields → add `userId`, `organizationId`, `plan`,
`orderId`. These are populated by the `hiddenFields` payload the app already
passes to `formbricks.track()`. Attach this survey to `order_completed` and
confirm all four arrive on the response.

The tradeoff to record: hidden fields require a code action, so a survey that
needs per-response context is no longer something a PM can create alone.

---

## 3. Requirement 4 — `{userId, organizationId}`

Three independent channels reach a Formbricks response:

| Channel | Set by | Shows up as | Also targetable? |
|---|---|---|---|
| Contact attributes | `setUserId` + `setAttributes` in `formbricks-provider.tsx` | contact record linked to the response | ✅ yes |
| Hidden fields | `track(..., { hiddenFields })` | fields next to the answers | ❌ no |
| Page URL metadata | automatic | `meta.url` on the response | ❌ no |

Run all three, then verify: switch identity in the header to
`usr_beta_001 / org_beta`, submit a response, and confirm the dashboard shows the
new contact and not the previous one. If it shows the old contact, `logout()` is
not being called on identity switch — that is a real bug you want to find here
rather than in production.

**Attribute key discipline:** Formbricks caps attribute *keys* at 150 per
environment. `organizationId` is one key with thousands of values. Never create a
key per tenant.

---

## 4. Requirement 3 — styling

`app/formbricks-overrides.css` is the one deploy. With a survey on screen, edit a
variable in that file and watch hot reload restyle the live survey. That is the
demonstration: the survey is part of your document, not an iframe or a shadow
root.

Then check the division of labour:

- What a PM can change alone: theme colours, radius, placement, question copy,
  logic, audience, activation.
- What still needs you: anything not covered by a documented token or class.

Any selector you write that is *not* in the documented list is private API —
re-verify it after every `@formbricks/js` upgrade.

---

## 5. Things to write down while you are in here

- How long propagation actually took, versus the documented 60 seconds.
- Whether a PM found the Actions screen without help.
- Whether pausing a survey removed it from a page already open, or only after a
  reload.
- Whether the Pro trial expired mid-PoC and what broke when it did.
- How fast you burned through the 2,000-response cap while testing, and what the
  overage rate turned out to be.
