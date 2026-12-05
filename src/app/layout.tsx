import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import AppShell from "@/components/AppShell";
import "./globals.css";

export const metadata: Metadata = {
  title: "SolutionsLens · GITEX 2026 Floor Copilot",
  description: "Mobile floor copilot for GITEX Global 2026: daily route, booth notes and on-the-spot follow-ups.",
  manifest: "/manifest.json",
  applicationName: "SolutionsLens",
  appleWebApp: { capable: true, title: "SolutionsLens", statusBarStyle: "black-translucent" },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon.svg", type: "image/svg+xml" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#020617",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <AppShell />
        {children}
      </body>
    </html>
  );
}
