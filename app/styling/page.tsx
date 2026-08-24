"use client";

import formbricks from "@formbricks/js";

import { PostHogApiSurvey } from "@/components/posthog-api-survey";
import { Btn, Card, Code, PageHeader } from "@/components/ui";
import { logSdk } from "@/lib/sdk-log";

export default function StylingPage() {
  return (
    <>
      <PageHeader
        title="Custom styling"
        lead="This is where the two tools diverge most. Formbricks renders into your DOM, so your stylesheet reaches it. PostHog renders into a shadow root, so it does not — unless you take over rendering entirely."
        tests={[
          "Formbricks: does app/formbricks-overrides.css actually change the survey chrome?",
          "Formbricks: does the survey follow your dark mode?",
          "PostHog popover: how close do the appearance tokens get, and does design accept it?",
          "PostHog API survey: fully custom rendering — the escape hatch, at the cost of owning the widget",
        ]}
      />

      <Card
        title="Formbricks — CSS from your own stylesheet"
        hint="Everything under #fbjs in app/formbricks-overrides.css. Edit that file, reload, see it change. Ship it once; PMs then restyle within those tokens from the theme editor."
      >
        <Btn
          onClick={() => {
            void formbricks.track("open_styling_survey");
            logSdk("formbricks", "track('open_styling_survey')");
          }}
          data-survey-id="styling-demo"
        >
          Trigger the styled survey
        </Btn>
        <p className="mt-4 text-sm text-slate-600 dark:text-slate-400">
          Register <Code>open_styling_survey</Code> as a code action in Formbricks
          and attach a survey to it. Then, with the survey on screen, edit a
          variable in <Code>app/formbricks-overrides.css</Code> — hot reload
          restyles it live. That is the whole demonstration: the survey is a
          normal part of your document.
        </p>
        <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">
          The catch worth writing down: this file is <em>your</em> code, so
          changing it is a deploy. It is a one-time deploy, but if design wants a
          new radius six months in, that is an engineering ticket — not a PM
          action.
        </p>
      </Card>

      <Card
        title="PostHog popover — appearance tokens only"
        hint="posthog-js renders the popover inside an open shadow root. There is no customCss field on SurveyAppearance; your stylesheet cannot reach in."
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 text-xs uppercase text-slate-500 dark:border-slate-800">
              <tr>
                <th className="py-2 pr-4">What you can set</th>
                <th className="py-2">Field</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-900">
              {[
                ["Background / border / text colours", "backgroundColor, borderColor, …"],
                ["Button colours + hover", "submitButtonColor, ratingButtonHoverColor"],
                ["Font family", "fontFamily"],
                ["Corner radius, padding, max width", "borderRadius, boxPadding, maxWidth"],
                ["Stacking order", "zIndex"],
                ["Position", "position (9 slots + next_to_trigger)"],
                ["Remove PostHog branding", "whiteLabel"],
                ["Arbitrary CSS", "— not available"],
              ].map(([a, b]) => (
                <tr key={a}>
                  <td className="py-2 pr-4">{a}</td>
                  <td className="py-2 font-mono text-xs">{b}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-4 text-sm text-slate-600 dark:text-slate-400">
          Practical test: put a screenshot of the PostHog popover next to a
          screenshot of the Formbricks one in your app, and show both to whoever
          owns the design system. If the themed popover passes, PostHog is nearly
          free and better at no-code targeting. If it does not, this decides the
          evaluation on its own.
        </p>
      </Card>

      <Card
        title="PostHog API survey — your rendering, their targeting"
        hint="Survey type 'API'. PostHog still owns definition, display conditions and results; you own the DOM. This is how requirement 3 becomes achievable on PostHog."
      >
        <PostHogApiSurvey />
        <p className="mt-4 text-sm text-slate-600 dark:text-slate-400">
          What you give up: question types your renderer does not implement,
          branching logic you would have to reimplement, and the guarantee that a
          PM adding a new question type does not break the widget. What you keep:
          no-code targeting, no-code activation, and results in the PostHog UI.
        </p>
        <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">
          Halfway house worth testing too:{" "}
          <Code>displaySurvey(id, {"{ displayType: 'inline', selector }"})</Code>{" "}
          on the Code action page renders PostHog&apos;s own widget into a
          container you choose — better placement control, same shadow-DOM
          styling ceiling.
        </p>
      </Card>
    </>
  );
}
