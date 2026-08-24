"use client";

import { useState } from "react";

import { Card, Code, PageHeader } from "@/components/ui";
import { logSdk } from "@/lib/sdk-log";
import styles from "./click.module.css";

export default function ClickTriggers() {
  const [clicks, setClicks] = useState<string[]>([]);

  const note = (label: string) => {
    setClicks((c) => [label, ...c].slice(0, 8));
    logSdk("app", "clicked", label);
  };

  return (
    <>
      <PageHeader
        title="Click triggers"
        lead="Both vendors can fire a survey off a click without you writing code — but they identify the element differently, and one of these ways breaks on your next deploy."
        tests={[
          "Formbricks: no-code Click action by CSS selector",
          "Formbricks: no-code Click action by Inner Text",
          "Formbricks: Click action requiring selector AND inner text",
          "PostHog: survey trigger on the $autocapture event, filtered to this element",
        ]}
      />

      <Card
        title="A. Stable hook — the convention to standardise on"
        hint="data-survey-id is yours, it is semantic, and no CSS refactor touches it. Target [data-survey-id='publish-listing'] in Formbricks; PostHog only accepts a class or an id, so also carry an id."
      >
        <button
          id="publish-listing"
          data-survey-id="publish-listing"
          onClick={() => note("publish-listing (stable hook)")}
          className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500"
        >
          Publish listing
        </button>
        <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">
          Formbricks selector: <Code>[data-survey-id=&quot;publish-listing&quot;]</Code>
          <br />
          PostHog &quot;Selector matches&quot; accepts class or id only:{" "}
          <Code>#publish-listing</Code>
        </p>
      </Card>

      <Card
        title="B. Inner text — survives a CSS refactor, breaks on a copy change"
        hint="Formbricks can match the visible label instead of a selector. Robust against styling churn, fragile against a PM renaming the button or a second language."
      >
        <button
          onClick={() => note("Request a callback (inner text)")}
          className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium dark:border-slate-700"
        >
          Request a callback
        </button>
        <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">
          Formbricks Inner Text: <Code>Request a callback</Code>. PostHog has no
          equivalent text matcher in display conditions — you would build a
          PostHog <em>action</em> on the autocapture element text instead.
        </p>
      </Card>

      <Card
        title="C. Hashed class — the trap"
        hint="This button's class comes from a CSS Module, so Next.js hashes it at build time. Inspect it, target that class, then rebuild and watch the survey stop firing with no error anywhere."
      >
        <button
          className={styles.publishButton}
          onClick={() => note("hashed class button")}
        >
          Archive listing
        </button>
        <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">
          Run this test deliberately. It is the strongest argument for shipping a{" "}
          <Code>data-survey-*</Code> convention in the one-time setup and telling
          PMs to target nothing else.
        </p>
      </Card>

      <Card
        title="D. Same label, two places"
        hint="Two buttons with identical text in different regions. Tests whether an inner-text-only rule over-fires, and whether combining selector AND text disambiguates."
      >
        <div className="flex flex-wrap gap-3">
          <div
            data-survey-region="billing"
            className="rounded border border-slate-200 p-3 dark:border-slate-800"
          >
            <p className="mb-2 text-xs uppercase text-slate-500">Billing</p>
            <button
              data-survey-id="billing-save"
              onClick={() => note("Save changes (billing)")}
              className="rounded border border-slate-300 px-3 py-1.5 text-sm dark:border-slate-700"
            >
              Save changes
            </button>
          </div>
          <div
            data-survey-region="profile"
            className="rounded border border-slate-200 p-3 dark:border-slate-800"
          >
            <p className="mb-2 text-xs uppercase text-slate-500">Profile</p>
            <button
              data-survey-id="profile-save"
              onClick={() => note("Save changes (profile)")}
              className="rounded border border-slate-300 px-3 py-1.5 text-sm dark:border-slate-700"
            >
              Save changes
            </button>
          </div>
        </div>
        <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">
          Formbricks combined rule: selector{" "}
          <Code>[data-survey-region=&quot;billing&quot;] button</Code> + inner text{" "}
          <Code>Save changes</Code>.
        </p>
      </Card>

      {clicks.length > 0 && (
        <Card title="Clicks this session">
          <ol className="space-y-1 font-mono text-xs">
            {clicks.map((c, i) => (
              <li key={i}>{c}</li>
            ))}
          </ol>
        </Card>
      )}
    </>
  );
}
