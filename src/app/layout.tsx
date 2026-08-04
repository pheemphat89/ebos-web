import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { Inter, Noto_Sans_Thai } from "next/font/google";
import { APP_NAME } from "@/config/navigation";
import "./globals.css";

/*
 * Typography per 05_UI_GUIDELINE ("Geist, Inter").
 *
 * Geist ships as an npm package rather than through next/font/google, so
 * it is imported directly. Inter is the body fallback. Noto Sans Thai is
 * appended because none of the Latin faces contain Thai glyphs — without
 * it, Thai text falls back to whatever the OS picks, which is inconsistent
 * across devices.
 */
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });

const notoSansThai = Noto_Sans_Thai({
  subsets: ["thai"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-noto-thai",
  display: "swap",
});

export const metadata: Metadata = {
  title: `${APP_NAME} — Enterprise Business Operating System`,
  description:
    "AI-powered Business Operating System for SMEs: costing, pricing, sales intelligence, analytics, forecasting and an AI copilot.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${GeistSans.variable} ${GeistMono.variable} ${inter.variable} ${notoSansThai.variable}`}
    >
      <body>{children}</body>
    </html>
  );
}
