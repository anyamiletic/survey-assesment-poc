/**
 * A tiny in-page log so you can see what the PoC told each SDK, without
 * keeping devtools open. Rendered by <SdkEventLog />.
 */

export type SdkLogEntry = {
  id: number;
  at: string;
  source: "formbricks" | "posthog" | "app";
  message: string;
  detail?: unknown;
};

type Listener = (entries: SdkLogEntry[]) => void;

let entries: SdkLogEntry[] = [];
let nextId = 1;
const listeners = new Set<Listener>();

export function logSdk(
  source: SdkLogEntry["source"],
  message: string,
  detail?: unknown,
) {
  const entry: SdkLogEntry = {
    id: nextId++,
    at: new Date().toLocaleTimeString([], { hour12: false }),
    source,
    message,
    detail,
  };
  entries = [entry, ...entries].slice(0, 100);
  listeners.forEach((l) => l(entries));
  // Mirror to the console so you can also grep it there.
  console.info(`[${source}] ${message}`, detail ?? "");
}

export function clearSdkLog() {
  entries = [];
  listeners.forEach((l) => l(entries));
}

export function subscribeSdkLog(listener: Listener) {
  listeners.add(listener);
  listener(entries);
  return () => {
    listeners.delete(listener);
  };
}

export function getSdkLog() {
  return entries;
}
