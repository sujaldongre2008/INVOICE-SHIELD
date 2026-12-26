import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "InvoiceShield — Inspect Suspicious Invoices Before You Pay",
  description:
    "Evidence-first phishing invoice and payment link triage for small businesses. Built by Team NOVATRIX (HLT-SEC-42).",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
