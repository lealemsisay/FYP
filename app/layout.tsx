import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { DM_Sans, Manrope } from "next/font/google";
import { validateAuthEnvironment } from "@/lib/env";
import "./globals.css";

validateAuthEnvironment();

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
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F8F6EF" },
    { media: "(prefers-color-scheme: dark)", color: "#0B1118" },
  ],
};

const themeScript = `
(function () {
  try {
    var saved = localStorage.getItem('edlegna-theme');
    var dark = saved === 'dark' || ((!saved || saved !== 'light') && window.matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.classList.toggle('dark', dark);
    document.documentElement.style.colorScheme = dark ? 'dark' : 'light';
  } catch (e) {}
})();
`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${manrope.variable} ${dmSans.variable}`}
    >
      <head>
        <Script
          id="edlegna-theme"
          strategy="beforeInteractive"
          dangerouslySetInnerHTML={{ __html: themeScript }}
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
