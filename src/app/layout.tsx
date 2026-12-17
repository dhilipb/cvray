import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import "./globals.css";
import { Providers } from "@/components/Providers";
import { AppShell } from "@/components/layout/AppShell";
import { ServiceWorker } from "@/components/ServiceWorker";

/* --------- Metadata --------- */

export const metadata: Metadata = {
  title: { default: "CVRay", template: "%s · CVRay" },
  description: "Tailor your Base CV to every job application with local AI CLIs.",
  icons: { apple: "/icons/apple-touch-icon.png" },
  appleWebApp: { capable: true, title: "CVRay", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = {
  themeColor: "#060508",
};

/* --------- Root Layout --------- */

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <body>
        <Providers>
          <AppShell>{children}</AppShell>
        </Providers>
        <ServiceWorker />
      </body>
    </html>
  );
}
