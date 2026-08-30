import type { Metadata } from "next";

import "@fontsource-variable/inter";
import "@fontsource-variable/jetbrains-mono";
import "./globals.css";

import { app } from "@/lib/app-config";

export const metadata: Metadata = {
  title: {
    default: app.name,
    template: `%s — ${app.name}`,
  },
  description: "A desktop-first academic operating system: plan, study, practice, review, measure.",
  applicationName: app.name,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="bg-ink-25">{children}</body>
    </html>
  );
}
