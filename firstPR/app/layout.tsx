import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "FirstPR: find an open-source issue you can actually get merged",
  description:
    "GitHub shows you every 'good first issue'. FirstPR shows you the ones that are unclaimed, in active repos, and beginner-friendly.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
