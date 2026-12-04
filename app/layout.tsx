import type { Metadata, Viewport } from "next";
import { DM_Sans, Manrope } from "next/font/google";
import "./globals.css";

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
  display: "swap",
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-dm-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Edlegna — Scholarship Discovery & Recommendation",
    template: "%s · Edlegna",
  },
  description:
    "Edlegna is an AI-assisted scholarship discovery and recommendation platform for university students. Find opportunities, understand eligibility and apply with confidence.",
  applicationName: "Edlegna",
  keywords: [
    "scholarships",
    "Ethiopia",
    "study abroad",
    "AI scholarship search",
    "university funding",
    "Edlegna",
  ],
};

export const viewport: Viewport = {
  themeColor: "#0B6D4F",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${manrope.variable} ${dmSans.variable}`}>
      <body>{children}</body>
    </html>
  );
}
