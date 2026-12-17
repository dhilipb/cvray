import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Providers } from "@/components/Providers";
import { AppShell } from "@/components/layout/AppShell";
import { ServiceWorker } from "@/components/ServiceWorker";
// Self-hosted fonts referenced by name in the theme and component styles ("Outfit", "Inter")
import "@fontsource/inter/400.css";
import "@fontsource/inter/500.css";
import "@fontsource/inter/600.css";
import "@fontsource/outfit/400.css";
import "@fontsource/outfit/500.css";
import "@fontsource/outfit/600.css";
import "@fontsource/outfit/700.css";
import "@fontsource/outfit/800.css";

/* --------- Metadata --------- */

export const metadata: Metadata = {
  title: { default: "CVRay", template: "%s · CVRay" },
  description: "Tailor your Base CV to every job application with local AI CLIs.",
  icons: { apple: "/icons/apple-touch-icon.png" },
  appleWebApp: { capable: true, title: "CVRay", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = {
  themeColor: "#0C0D10",
};

/* --------- Root Layout --------- */

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Providers>
          <AppShell>{children}</AppShell>
        </Providers>
        <ServiceWorker />
      </body>
    </html>
  );
}
