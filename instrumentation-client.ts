import posthog from "posthog-js";

import { logSdk } from "@/lib/sdk-log";

/**
 * Next.js runs this file on the client before hydration — it is the documented
 * place to boot posthog-js in an App Router app.
 *
 * Surveys are ON by default. `disable_surveys: true` would kill them; we set it
 * explicitly to `false` so nobody wonders.
 */
const token = process.env.NEXT_PUBLIC_POSTHOG_KEY;

if (token) {
  posthog.init(token, {
    api_host: process.env.NEXT_PUBLIC_POSTHOG_HOST ?? "https://eu.i.posthog.com",
    // Only needed when you proxy api_host through your own domain.
    ui_host: process.env.NEXT_PUBLIC_POSTHOG_UI_HOST,

    // Opts into the current recommended defaults, which include SPA-aware
    // pageview capture (history_change) — that is what makes PostHog's URL
    // display conditions re-evaluate on client-side navigation.
    defaults: "2026-05-30",

    disable_surveys: false,

    // Autocapture is what lets a PM build a "user sends event" survey trigger
    // on $autocapture / $rageclick without you instrumenting anything.
    autocapture: true,

    loaded: (ph) => {
      logSdk("posthog", "init complete", {
        distinctId: ph.get_distinct_id(),
        host: process.env.NEXT_PUBLIC_POSTHOG_HOST,
      });
    },
  });
} else {
  logSdk("posthog", "NEXT_PUBLIC_POSTHOG_KEY missing — PostHog disabled");
}
