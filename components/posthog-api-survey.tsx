"use client";

import { useCallback, useEffect, useState } from "react";
import posthog from "posthog-js";
import type { Survey } from "posthog-js";

import { useIdentity } from "@/components/identity-provider";
import { logSdk } from "@/lib/sdk-log";

/**
 * A fully custom-styled PostHog survey.
 *
 * PostHog's popover renders into a shadow root, so your stylesheet cannot reach
 * it and there is no custom-CSS field — you get the appearance tokens and
 * nothing more. The way around that is the **API survey type**: PostHog keeps
 * owning the survey definition, targeting, display conditions and results, and
 * you own the rendering. That makes requirement 3 achievable on PostHog too,
 * at the cost of the widget being your code.
 *
 * The contract you must honour is the event names and property shape:
 *   survey shown      { $survey_id }
 *   survey dismissed  { $survey_id }
 *   survey sent       { $survey_id, $survey_response_<questionId>: value }
 *
 * Get `$survey_response_<questionId>` wrong and the response is captured but
 * never shows up in the survey results view.
 */
export function PostHogApiSurvey() {
  const { identity } = useIdentity();
  const [survey, setSurvey] = useState<Survey | null>(null);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string | string[]>>({});
  const [done, setDone] = useState(false);

  // Fetch the surveys this user currently matches. onFeatureFlags() first,
  // because flag-linked display conditions need flag values to be loaded.
  useEffect(() => {
    if (!process.env.NEXT_PUBLIC_POSTHOG_KEY) return;

    posthog.onFeatureFlags(() => {
      posthog.getActiveMatchingSurveys((surveys) => {
        const apiSurvey = surveys.find((s) => s.type === "api") ?? null;
        setSurvey(apiSurvey);
        setIndex(0);
        setAnswers({});
        setDone(false);
        logSdk(
          "posthog",
          `getActiveMatchingSurveys → ${surveys.length} matching, ${
            apiSurvey ? "1 of type api" : "none of type api"
          }`,
          surveys.map((s) => `${s.type}:${s.name}`),
        );
      }, true);
    });
  }, [identity]);

  // `survey shown` — PostHog does not emit this for you on API surveys.
  useEffect(() => {
    if (!survey) return;
    posthog.capture("survey shown", {
      $survey_id: survey.id,
      organizationId: identity.organizationId,
    });
    logSdk("posthog", "capture('survey shown')", survey.id);
  }, [survey, identity.organizationId]);

  const dismiss = useCallback(() => {
    if (!survey) return;
    posthog.capture("survey dismissed", {
      $survey_id: survey.id,
      organizationId: identity.organizationId,
    });
    logSdk("posthog", "capture('survey dismissed')", survey.id);
    setSurvey(null);
  }, [survey, identity.organizationId]);

  const submit = useCallback(
    (final: Record<string, string | string[]>) => {
      if (!survey) return;

      const props: Record<string, unknown> = {
        $survey_id: survey.id,
        // Requirement: tie the response to the tenant. This rides on the event
        // itself, so it is queryable in the survey results table without
        // depending on person or group properties.
        userId: identity.userId,
        organizationId: identity.organizationId,
        plan: identity.plan,
      };

      // ID-based response keys are the supported format.
      survey.questions.forEach((q, i) => {
        const key = q.id ?? String(i);
        if (final[key] !== undefined) {
          props[`$survey_response_${q.id ?? i}`] = final[key];
        }
      });

      posthog.capture("survey sent", props);
      logSdk("posthog", "capture('survey sent')", props);
      setDone(true);
    },
    [survey, identity],
  );

  if (!survey) {
    return (
      <p className="text-sm text-slate-500">
        No active <b>API</b>-type survey matches this user right now. Create one
        in PostHog with type <b>API</b> and display conditions that include this
        page, then reload.
      </p>
    );
  }

  if (done) {
    return (
      <div className="rounded-lg border border-emerald-300 bg-emerald-50 p-4 text-sm dark:border-emerald-800 dark:bg-emerald-950">
        Thanks — response sent with{" "}
        <code>organizationId={identity.organizationId}</code>. Check PostHog →
        Surveys → {survey.name} → Responses.
      </div>
    );
  }

  const q = survey.questions[index];
  const qKey = q.id ?? String(index);
  const isLast = index === survey.questions.length - 1;

  const advance = (value: string | string[]) => {
    const next = { ...answers, [qKey]: value };
    setAnswers(next);
    if (isLast) submit(next);
    else setIndex((i) => i + 1);
  };

  return (
    /* Styled entirely with your own design system — no shadow DOM in sight. */
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[11px] uppercase tracking-wide text-slate-400">
            {survey.name} · question {index + 1} of {survey.questions.length}
          </p>
          <h3 className="mt-1 font-semibold">{q.question}</h3>
          {q.description && (
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              {q.description}
            </p>
          )}
        </div>
        <button
          onClick={dismiss}
          aria-label="Dismiss survey"
          className="text-slate-400 hover:text-slate-600"
        >
          ✕
        </button>
      </div>

      <div className="mt-4">
        {q.type === "open" && (
          <OpenAnswer buttonText={q.buttonText ?? "Next"} onSubmit={advance} />
        )}

        {q.type === "rating" && (
          <div className="flex flex-wrap gap-2">
            {Array.from({ length: q.scale }).map((_, i) => (
              <button
                key={i}
                onClick={() => advance(String(i + 1))}
                className="h-10 w-10 rounded-lg border border-slate-300 text-sm font-medium hover:border-indigo-500 hover:bg-indigo-50 dark:border-slate-700 dark:hover:bg-indigo-950"
              >
                {q.display === "emoji" ? ["😞", "😐", "🙂", "😀", "🤩"][i] ?? i + 1 : i + 1}
              </button>
            ))}
          </div>
        )}

        {(q.type === "single_choice" || q.type === "multiple_choice") && (
          <ChoiceAnswer
            choices={q.choices ?? []}
            multiple={q.type === "multiple_choice"}
            buttonText={q.buttonText ?? "Next"}
            onSubmit={advance}
          />
        )}

        {q.type === "link" && (
          <a
            href={q.link ?? "#"}
            target="_blank"
            rel="noreferrer"
            onClick={() => advance(q.link ?? "")}
            className="inline-block rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white"
          >
            {q.buttonText ?? "Open"}
          </a>
        )}
      </div>
    </div>
  );
}

function OpenAnswer({
  buttonText,
  onSubmit,
}: {
  buttonText: string;
  onSubmit: (v: string) => void;
}) {
  const [value, setValue] = useState("");
  return (
    <>
      <textarea
        value={value}
        onChange={(e) => setValue(e.target.value)}
        rows={3}
        className="w-full rounded-lg border border-slate-300 p-3 text-sm dark:border-slate-700 dark:bg-slate-950"
      />
      <button
        onClick={() => onSubmit(value)}
        className="mt-3 rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500"
      >
        {buttonText}
      </button>
    </>
  );
}

function ChoiceAnswer({
  choices,
  multiple,
  buttonText,
  onSubmit,
}: {
  choices: string[];
  multiple: boolean;
  buttonText: string;
  onSubmit: (v: string | string[]) => void;
}) {
  const [picked, setPicked] = useState<string[]>([]);

  const toggle = (c: string) => {
    if (!multiple) {
      onSubmit(c);
      return;
    }
    setPicked((p) => (p.includes(c) ? p.filter((x) => x !== c) : [...p, c]));
  };

  return (
    <>
      <div className="space-y-2">
        {choices.map((c) => (
          <button
            key={c}
            onClick={() => toggle(c)}
            className={`block w-full rounded-lg border px-3 py-2 text-left text-sm ${
              picked.includes(c)
                ? "border-indigo-500 bg-indigo-50 dark:bg-indigo-950"
                : "border-slate-300 dark:border-slate-700"
            }`}
          >
            {c}
          </button>
        ))}
      </div>
      {multiple && (
        <button
          onClick={() => onSubmit(picked)}
          className="mt-3 rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500"
        >
          {buttonText}
        </button>
      )}
    </>
  );
}
