import type { NextConfig } from "next";

const posthogHost =
  process.env.NEXT_PUBLIC_POSTHOG_HOST ?? "https://eu.i.posthog.com";
const formbricksHost =
  process.env.NEXT_PUBLIC_FORMBRICKS_APP_URL ?? "http://localhost:3000";

const nextConfig: NextConfig = {
  // Both SDKs load their real payload from the vendor at runtime — that is what
  // makes no-deploy survey changes possible, and it is also what a strict CSP
  // will block. Get the allowlist right in the PoC, not in production.
  //
  // NOTE: PostHog survey popovers render inside a shadow root using INLINE
  // styles, which is why 'unsafe-inline' appears under style-src. Formbricks
  // supports a nonce instead — see formbricks.setNonce() in the SDK types.
  async headers() {
    if (process.env.NODE_ENV !== "production") return [];
    return [
      {
        source: "/:path*",
        headers: [
          {
            key: "Content-Security-Policy",
            value: [
              `default-src 'self'`,
              `script-src 'self' 'unsafe-inline' ${posthogHost} ${formbricksHost} https://*.posthog.com`,
              `style-src 'self' 'unsafe-inline' ${formbricksHost}`,
              `connect-src 'self' ${posthogHost} ${formbricksHost} https://*.posthog.com`,
              `img-src 'self' data: blob: ${posthogHost} ${formbricksHost}`,
              `font-src 'self' data:`,
              `worker-src 'self' blob:`,
            ].join("; "),
          },
        ],
      },
    ];
  },

  // Optional: reverse-proxy PostHog through your own origin so ad blockers do
  // not eat the survey payload. Uncomment, then set
  // NEXT_PUBLIC_POSTHOG_HOST=/ingest and NEXT_PUBLIC_POSTHOG_UI_HOST to the
  // real UI origin.
  //
  // async rewrites() {
  //   return [
  //     { source: "/ingest/static/:path*", destination: "https://eu-assets.i.posthog.com/static/:path*" },
  //     { source: "/ingest/:path*", destination: "https://eu.i.posthog.com/:path*" },
  //   ];
  // },
  // skipTrailingSlashRedirect: true,
};

export default nextConfig;
