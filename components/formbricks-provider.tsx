"use client";

import { useEffect, useRef } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import formbricks from "@formbricks/js";

import { useIdentity } from "@/components/identity-provider";
import { attributesFor } from "@/lib/identity";
import { logSdk } from "@/lib/sdk-log";

const workspaceId = process.env.NEXT_PUBLIC_FORMBRICKS_WORKSPACE_ID;
const appUrl = process.env.NEXT_PUBLIC_FORMBRICKS_APP_URL;

/**
 * Formbricks boot + identity + SPA route registration.
 *
 * Must be inside <Suspense> because it reads useSearchParams().
 */
export function FormbricksProvider() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { identity } = useIdentity();
  const ready = useRef<Promise<void> | null>(null);
  const currentUser = useRef<string | null>(null);

  // 1. setup() — once per page load.
  useEffect(() => {
    if (!workspaceId || !appUrl) {
      logSdk(
        "formbricks",
        "NEXT_PUBLIC_FORMBRICKS_WORKSPACE_ID / _APP_URL missing — Formbricks disabled",
      );
      return;
    }
    if (ready.current) return;

    // v5 renamed environmentId -> workspaceId. environmentId still works but is
    // deprecated; if your self-hosted build predates the rename, swap the key.
    ready.current = formbricks
      .setup({ workspaceId, appUrl })
      .then(() => logSdk("formbricks", "setup complete", { workspaceId, appUrl }))
      .catch((e) => logSdk("formbricks", "setup FAILED", String(e)));
  }, []);

  // 2. identity — setUserId + setAttributes, re-run when the identity changes.
  useEffect(() => {
    if (!ready.current) return;

    void ready.current.then(async () => {
      try {
        // Switching users mid-session: logout() clears the previous contact so
        // responses are not attributed to the wrong person.
        if (currentUser.current && currentUser.current !== identity.userId) {
          await formbricks.logout();
          logSdk("formbricks", "logout (identity switch)");
        }

        await formbricks.setUserId(identity.userId);
        await formbricks.setAttributes(attributesFor(identity));
        currentUser.current = identity.userId;

        logSdk("formbricks", "setUserId + setAttributes", {
          userId: identity.userId,
          ...attributesFor(identity),
        });
      } catch (e) {
        logSdk("formbricks", "identity FAILED", String(e));
      }
    });
  }, [identity]);

  // 3. SPA route changes. Client-side navigation fires no page load, so URL-based
  //    display logic and page-view actions never re-evaluate without this call.
  //    Miss it and PM-authored page-view triggers silently never fire.
  useEffect(() => {
    if (!ready.current) return;
    void ready.current.then(() => {
      void formbricks.registerRouteChange();
      logSdk("formbricks", "registerRouteChange", {
        path: pathname,
        query: searchParams.toString(),
      });
    });
  }, [pathname, searchParams]);

  return null;
}
