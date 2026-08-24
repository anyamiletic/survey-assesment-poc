"use client";

import { useState } from "react";
import formbricks from "@formbricks/js";
import posthog from "posthog-js";

import { Btn, Card, Code, PageHeader } from "@/components/ui";
import { useIdentity } from "@/components/identity-provider";
import { logSdk } from "@/lib/sdk-log";

export default function CodeActions() {
  const { identity } = useIdentity();
  const [eventName, setEventName] = useState("checkout_completed");
  const [surveyId, setSurveyId] = useState("");

  const trackFormbricks = async () => {
    await formbricks.track(eventName, {
      hiddenFields: {
        userId: identity.userId,
        organizationId: identity.organizationId,
        plan: identity.plan,
        firedAt: new Date().toISOString(),
      },
    });
    logSdk("formbricks", `track('${eventName}') with hiddenFields`, {
      organizationId: identity.organizationId,
    });
  };

  const capturePostHog = () => {
    posthog.capture(eventName, {
      organizationId: identity.organizationId,
      plan: identity.plan,
    });
    logSdk("posthog", `capture('${eventName}')`);
  };

  const listMatching = () => {
    // Wrap in onFeatureFlags() when any survey targets a feature flag —
    // otherwise flag values may not be loaded when conditions are evaluated.
    posthog.onFeatureFlags(() => {
      posthog.getActiveMatchingSurveys((surveys) => {
        logSdk(
          "posthog",
          `getActiveMatchingSurveys → ${surveys.length}`,
          surveys.map((s) => ({ id: s.id, name: s.name, type: s.type })),
        );
      }, true);
    });
  };

  return (
    <>
      <PageHeader
        title="Code actions & custom events"
        lead="The escape hatch. Everything the no-code actions cannot express — a server-confirmed success, a multi-step wizard finishing, a value threshold being crossed — goes through a tracked event. The cost is that this survey is no longer fully no-code: the event name is in your bundle."
        tests={[
          "Formbricks: code action registered in the dashboard, fired with formbricks.track()",
          "Formbricks: hidden fields carrying {userId, organizationId} onto the response",
          "PostHog: 'User sends events' survey trigger on a custom capture",
          "PostHog: programmatic display with displaySurvey() — the fully manual path",
        ]}
      />

      <Card
        title="1. Register the event name in each dashboard first"
        hint="Formbricks: Actions → Add action → Code, with this exact key. PostHog: Survey → Display conditions → User sends events."
      >
        <label className="block text-xs uppercase tracking-wide text-slate-500">
          Event name
        </label>
        <input
          value={eventName}
          onChange={(e) => setEventName(e.target.value)}
          className="mt-1 w-full rounded border border-slate-300 px-3 py-2 font-mono text-sm dark:border-slate-700 dark:bg-slate-900"
        />
        <div className="mt-4 flex flex-wrap gap-2">
          <Btn onClick={trackFormbricks}>formbricks.track()</Btn>
          <Btn onClick={capturePostHog} className="bg-orange-600 hover:bg-orange-500">
            posthog.capture()
          </Btn>
        </div>
      </Card>

      <Card
        title="2. Hidden fields — per-response context"
        hint="Formbricks only. Create the field key in the survey editor first, then it arrives on the response next to the answers."
      >
        <pre className="overflow-x-auto rounded bg-slate-100 p-3 text-xs dark:bg-slate-800">
{`formbricks.track("${eventName}", {
  hiddenFields: {
    userId: "${identity.userId}",
    organizationId: "${identity.organizationId}",
    plan: "${identity.plan}",
  },
});`}
        </pre>
        <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">
          Note the tradeoff: hidden fields are the only way to attach{" "}
          <em>this response&apos;s</em> context rather than the user&apos;s
          standing attributes, but populating them requires a code action — so
          the survey stops being something a PM can create alone.
        </p>
      </Card>

      <Card
        title="3. PostHog programmatic display"
        hint="Paste a survey ID from the PostHog UI. displaySurvey() shows it on demand; renderSurvey() is the deprecated predecessor."
      >
        <input
          value={surveyId}
          onChange={(e) => setSurveyId(e.target.value)}
          placeholder="0192abcd-…  (survey id)"
          className="w-full rounded border border-slate-300 px-3 py-2 font-mono text-sm dark:border-slate-700 dark:bg-slate-900"
        />
        <div className="mt-3 flex flex-wrap gap-2">
          <Btn onClick={listMatching} className="bg-slate-700 hover:bg-slate-600">
            getActiveMatchingSurveys()
          </Btn>
          <Btn
            disabled={!surveyId}
            onClick={() => {
              posthog.displaySurvey(surveyId, {
                displayType: "popover",
                position: "next_to_trigger",
                selector: "#displaysurvey-anchor",
                // true = show it even if this user does not match the survey's
                // display conditions. Handy for testing, dangerous in
                // production: it bypasses the targeting a PM configured.
                ignoreConditions: true,
                ignoreDelay: true,
                properties: {
                  organizationId: identity.organizationId,
                  surfacedBy: "code-action-page",
                },
              });
              logSdk("posthog", "displaySurvey(popover, next_to_trigger)", surveyId);
            }}
          >
            displaySurvey — popover
          </Btn>
          <Btn
            disabled={!surveyId}
            onClick={() => {
              posthog.displaySurvey(surveyId, {
                displayType: "inline",
                selector: "#displaysurvey-inline",
                ignoreConditions: true,
                ignoreDelay: true,
                properties: { organizationId: identity.organizationId },
              });
              logSdk("posthog", "displaySurvey(inline)", surveyId);
            }}
            className="bg-orange-600 hover:bg-orange-500"
          >
            displaySurvey — inline
          </Btn>
        </div>

        <div
          id="displaysurvey-anchor"
          className="mt-5 inline-block rounded border border-dashed border-slate-300 px-3 py-2 text-sm text-slate-500 dark:border-slate-700"
        >
          popover anchor
        </div>
        <div
          id="displaysurvey-inline"
          className="mt-4 min-h-24 rounded border border-dashed border-slate-300 p-3 dark:border-slate-700"
        >
          <span className="text-sm text-slate-500">
            inline survey renders here
          </span>
        </div>

        <p className="mt-4 text-sm text-slate-600 dark:text-slate-400">
          <Code>properties</Code> is attached to every survey event this display
          emits (<Code>survey shown</Code>, <Code>survey sent</Code>,{" "}
          <Code>survey dismissed</Code>) — a second route for{" "}
          <Code>organizationId</Code> that does not depend on person properties.
        </p>
      </Card>
    </>
  );
}
