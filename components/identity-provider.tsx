"use client";

import { createContext, useContext, useMemo, useSyncExternalStore } from "react";

import { DEFAULT_IDENTITY, type Identity } from "@/lib/identity";
import {
  getIdentitySnapshot,
  getIdentityServerSnapshot,
  setIdentityById,
  subscribeIdentity,
} from "@/lib/identity-store";

type Ctx = {
  identity: Identity;
  setIdentity: (userId: string) => void;
};

const IdentityContext = createContext<Ctx>({
  identity: DEFAULT_IDENTITY,
  setIdentity: () => {},
});

export function IdentityProvider({ children }: { children: React.ReactNode }) {
  const identity = useSyncExternalStore(
    subscribeIdentity,
    getIdentitySnapshot,
    // Server render always uses the default, so hydration matches; React then
    // re-renders with the persisted choice.
    getIdentityServerSnapshot,
  );

  const value = useMemo(
    () => ({ identity, setIdentity: setIdentityById }),
    [identity],
  );

  return (
    <IdentityContext.Provider value={value}>{children}</IdentityContext.Provider>
  );
}

export function useIdentity() {
  return useContext(IdentityContext);
}
