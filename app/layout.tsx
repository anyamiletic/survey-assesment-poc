import type { Metadata } from "next";
import { Suspense } from "react";

import "./globals.css";
// Scoped overrides for Formbricks app surveys. Loaded from YOUR stylesheet
// because Formbricks renders into your DOM (#fbjs) rather than a shadow root.
import "./formbricks-overrides.css";

import { Chrome } from "@/components/chrome";
import { FormbricksProvider } from "@/components/formbricks-provider";
import { IdentityProvider } from "@/components/identity-provider";
import { PostHogProvider } from "@/components/posthog-provider";
import { SdkEventLog } from "@/components/sdk-event-log";

export const metadata: Metadata = {
  title: "Formbricks + PostHog survey PoC",
  description: "Trigger, styling and tenant-attribution tests for in-app surveys",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="bg-white text-slate-900 antialiased dark:bg-slate-950 dark:text-slate-100">
        <IdentityProvider>
          <PostHogProvider>
            {/* useSearchParams() inside FormbricksProvider requires a Suspense boundary */}
            <Suspense fallback={null}>
              <FormbricksProvider />
            </Suspense>
            <Chrome>{children}</Chrome>
            <SdkEventLog />
          </PostHogProvider>
        </IdentityProvider>
      </body>
    </html>
  );
}
