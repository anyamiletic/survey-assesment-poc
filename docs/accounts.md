# Accounts — what to sign up for, and what it costs

Both tools are used as **managed cloud products**. That is not a shortcut: a
vendor-hosted targeting engine evaluating rules at runtime in the browser is
precisely the mechanism that makes no-deploy survey changes possible. Self-hosting
would change the operational story without changing any of the four things this
PoC tests, and in PostHog's case would probably prevent the test entirely.

Total cost of running the full matrix: **about $74, cancellable after a month.**

---

## Formbricks Cloud

<https://app.formbricks.com> → sign up → create a workspace → **Settings →
Website & App Connection** → copy the workspace ID.

Hosted in Frankfurt, which helps if your tenants are European.

**Start the Pro trial, or upgrade, before you begin.** Contact identification and
attribute-based targeting — `setUserId` and `setAttributes`, i.e. the entire
`{userId, organizationId}` half of this PoC — are gated. On Cloud that gate is
Pro ($74/mo, 2,000 responses). The docs sometimes call the same gate "Enterprise
Edition" and link to the self-hosting license page; the vocabularies differ, the
gate is the same. Without it those calls silently do nothing and you will
wrongly conclude the product cannot do requirement 4.

Two things worth getting in writing from sales while you have their attention,
because neither is published:

- the per-response overage rate above 2,000/month;
- webhook retry semantics.

At marketplace scale an exit-intent survey generates volume against that cap
fast, and webhooks are your only data path.

**Propagation:** up to 60 seconds for any change to actions, surveys or workspace
settings — server-side cached. A trigger that "doesn't work" for 40 seconds is
not a finding yet.

**Browser floor:** Chrome/Edge 111+, Firefox 128+, Safari 16.4+. Check that
against your traffic before you get attached to the tool.

---

## PostHog Cloud

<https://posthog.com> → sign up → **Project settings → Project API key** (`phc_…`).

Pick the region deliberately: `https://eu.i.posthog.com` or
`https://us.i.posthog.com`. It goes in `NEXT_PUBLIC_POSTHOG_HOST` and cannot be
changed later without a new project.

**Free** to 1,500 survey responses/month, which is far more than a PoC needs.
Surveys and webhooks are ungated on the free tier — the thing that is *not* free
is **group analytics**, a paid add-on. This PoC therefore sets `organizationId`
as a person property and a super property as well as a group, so requirement 4
is testable without buying the add-on. See `docs/posthog-setup.md` for why that
redundancy matters.

Do not spend a day self-hosting PostHog for this. Their own docs say self-hosted
deployments are officially unsupported, want roughly 4 vCPU / 16 GB RAM / 30 GB
disk, and describe paid-plan features as Cloud-only — with Surveys referenced
that way. You would build the infrastructure and still not be able to run the
tests.

---

## Ad blockers

PostHog's ingest domain is on common blocklists. If events stop arriving,
uncomment the rewrites block in `next.config.ts` and set
`NEXT_PUBLIC_POSTHOG_HOST=/ingest` — the reverse proxy you would ship anyway.

Worth doing during the PoC rather than after, because a blocked survey looks
exactly like a survey that did not match its conditions, and you will waste an
afternoon on the wrong hypothesis.
