import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "BrieflyPicked — Hire on evidence, not resume claims",
  description: "Technical interview rooms and evidence-based logic reports for hiring agencies and startups.",
  icons: { icon: "/favicon.svg" },
  openGraph: {
    title: "BrieflyPicked — Hire on evidence, not resume claims",
    description: "Technical interview rooms and evidence-based logic reports for hiring agencies and startups.",
    type: "website",
    siteName: "BrieflyPicked",
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600&family=Inter:wght@400;500;600;700&family=Manrope:wght@600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
