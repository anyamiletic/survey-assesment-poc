"use client";

import { useEffect } from "react";
import posthog from "posthog-js";
import { PostHogProvider as Provider } from "posthog-js/react";

import { useIdentity } from "@/components/identity-provider";
import { attributesFor } from "@/lib/identity";
import { logSdk } from "@/lib/sdk-log";

/**
 * PostHog identity wiring.
 *
 * Three channels put {userId, organizationId} on a survey response, and they are
 * NOT interchangeable:
 *
 *  1. `identify(userId, personProps)` — person properties. These are targetable
 *     in "Person properties" display conditions AND they are the ones documented
 *     to appear on the survey webhook payload.
 *  2. `group('organization', orgId, groupProps)` — group analytics. Targetable via
 *     group property conditions, but group analytics is a PAID add-on and the
 *     survey destination payload does NOT document group properties. So we set
 *     organizationId as a *person* property as well — belt and braces.
 *  3. `register()` — super properties, attached to every event this session,
 *     including `survey sent`. This is the one that reliably lands on the event
 *     itself, which is what you query in the survey results table.
 */
function PostHogIdentity() {
  const { identity } = useIdentity();

  useEffect(() => {
    if (!process.env.NEXT_PUBLIC_POSTHOG_KEY) return;

    // Switching identity in a real app means a new login: reset first so the
    // previous person's distinct_id is not merged into this one.
    posthog.reset();

    // 1. person properties
    posthog.identify(identity.userId, {
      ...attributesFor(identity),
      // Deliberately no email/name — keep PII out of the vendor. Join in your DB.
    });

    // 2. group analytics (paid add-on; harmless if you are not on it)
    posthog.group("organization", identity.organizationId, {
      name: identity.organizationName,
      plan: identity.plan,
    });

    // 3. super properties — ride along on `survey sent`, `survey shown`, etc.
    posthog.register({
      organizationId: identity.organizationId,
      plan: identity.plan,
      role: identity.role,
    });

    logSdk("posthog", "identify + group + register", {
      userId: identity.userId,
      organizationId: identity.organizationId,
    });
  }, [identity]);

  return null;
}

export function PostHogProvider({ children }: { children: React.ReactNode }) {
  if (!process.env.NEXT_PUBLIC_POSTHOG_KEY) return <>{children}</>;

  return (
    <Provider client={posthog}>
      <PostHogIdentity />
      {children}
    </Provider>
  );
}
