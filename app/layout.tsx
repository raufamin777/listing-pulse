import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "https://listing-pulse-hazel.vercel.app";
const DESC =
  "Turn supplier specs and competitor complaints into SEO-ready Amazon and Walmart listings: title, 5 bullets, description and backend search terms in seconds.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: {
    default: "ListingPulse – AI Amazon & Walmart Listing Generator",
    template: "%s | ListingPulse",
  },
  description: DESC,
  openGraph: {
    type: "website",
    siteName: "ListingPulse",
    title: "ListingPulse – AI Amazon & Walmart Listing Generator",
    description: DESC,
    url: SITE,
  },
  twitter: { card: "summary", title: "ListingPulse – AI Listing Generator", description: DESC },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
