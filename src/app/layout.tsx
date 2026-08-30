import type { Metadata } from "next";

import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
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
    <html lang="en" className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <body className="bg-paper">{children}</body>
    </html>
  );
}
