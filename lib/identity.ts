/**
 * Fake multi-tenant identity for the PoC.
 *
 * In the real app this comes from your session. Here it is a dropdown so you can
 * switch {userId, organizationId} at runtime and watch what each vendor stamps
 * onto the response.
 */

export type Identity = {
  userId: string;
  organizationId: string;
  organizationName: string;
  plan: "free" | "pro" | "enterprise";
  role: "admin" | "member";
  email: string;
};

export const IDENTITIES: Identity[] = [
  {
    userId: "usr_alpha_001",
    organizationId: "org_alpha",
    organizationName: "Alpha Logistics",
    plan: "enterprise",
    role: "admin",
    email: "ada@alpha.example",
  },
  {
    userId: "usr_alpha_002",
    organizationId: "org_alpha",
    organizationName: "Alpha Logistics",
    plan: "enterprise",
    role: "member",
    email: "ben@alpha.example",
  },
  {
    userId: "usr_beta_001",
    organizationId: "org_beta",
    organizationName: "Beta Retail",
    plan: "pro",
    role: "admin",
    email: "cleo@beta.example",
  },
  {
    userId: "usr_gamma_001",
    organizationId: "org_gamma",
    organizationName: "Gamma Studios",
    plan: "free",
    role: "member",
    email: "dev@gamma.example",
  },
];

export const DEFAULT_IDENTITY = IDENTITIES[0];

export const IDENTITY_STORAGE_KEY = "survey-poc:identity";

/**
 * The attribute payload pushed to both vendors.
 *
 * Rule of thumb from the tool comparison: send opaque IDs, keep the key count
 * small and stable (Formbricks caps attribute *keys* at 150 per environment, so
 * `organizationId` must be one key with many values, never a key per tenant),
 * and treat everything here as a *targeting hint* rather than a source of truth.
 */
export function attributesFor(identity: Identity): Record<string, string> {
  return {
    organizationId: identity.organizationId,
    organizationName: identity.organizationName,
    plan: identity.plan,
    role: identity.role,
  };
}

export function loadIdentity(): Identity {
  if (typeof window === "undefined") return DEFAULT_IDENTITY;
  try {
    const raw = window.localStorage.getItem(IDENTITY_STORAGE_KEY);
    if (!raw) return DEFAULT_IDENTITY;
    const userId = JSON.parse(raw) as string;
    return IDENTITIES.find((i) => i.userId === userId) ?? DEFAULT_IDENTITY;
  } catch {
    return DEFAULT_IDENTITY;
  }
}

export function persistIdentity(identity: Identity) {
  try {
    window.localStorage.setItem(
      IDENTITY_STORAGE_KEY,
      JSON.stringify(identity.userId),
    );
  } catch {
    /* private mode, ignore */
  }
}
