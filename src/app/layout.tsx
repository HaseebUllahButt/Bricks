import type { Metadata, Viewport } from "next";
import { DBProvider } from "@/components/DBProvider";
import AppShell from "@/components/AppShell";
import "./globals.css";

export const metadata: Metadata = {
  applicationName: "Munshi App",
  title: { default: "Munshi — Kiln Management", template: "%s — Munshi" },
  description: "Offline-first Brick Kiln Management System",
  appleWebApp: { capable: true, statusBarStyle: "black-translucent", title: "Munshi" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#0f172a",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <DBProvider>
          <AppShell>{children}</AppShell>
        </DBProvider>
      </body>
    </html>
  );
}
