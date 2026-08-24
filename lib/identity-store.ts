/**
 * A tiny external store for the fake identity, so React can read it with
 * useSyncExternalStore instead of a setState-in-effect. Keeps hydration honest:
 * the server always renders DEFAULT_IDENTITY, and React re-renders with the
 * persisted value after hydration.
 */

import {
  DEFAULT_IDENTITY,
  IDENTITIES,
  type Identity,
  loadIdentity,
  persistIdentity,
} from "@/lib/identity";
import { logSdk } from "@/lib/sdk-log";

let current: Identity | null = null;
const listeners = new Set<() => void>();

export function subscribeIdentity(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getIdentitySnapshot(): Identity {
  current ??= loadIdentity();
  return current;
}

export function getIdentityServerSnapshot(): Identity {
  return DEFAULT_IDENTITY;
}

export function setIdentityById(userId: string) {
  const next = IDENTITIES.find((i) => i.userId === userId);
  if (!next || next === current) return;
  current = next;
  persistIdentity(next);
  logSdk("app", "identity switched", {
    userId: next.userId,
    organizationId: next.organizationId,
  });
  listeners.forEach((l) => l());
}
