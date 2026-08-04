import type { Metadata } from "next";
import { Inter, Plus_Jakarta_Sans, IBM_Plex_Sans, Noto_Sans_Thai } from "next/font/google";
import { getLocale } from "@/lib/i18n/locale";
import "./globals.css";

/*
 * Typography per the HIVE CI (3.3):
 *   English — Plus Jakarta Sans (heading), Inter (body), IBM Plex Sans (number)
 *   Thai    — LINE Seed Sans TH
 *
 * Loading the families here, once at the root, is what makes the
 * --font-* variables in globals.css resolve to real typefaces rather
 * than the OS default.
 *
 * LINE Seed Sans TH is NOT on Google Fonts, so it cannot be loaded here.
 * globals.css lists it first in every stack so it takes effect as soon as
 * the files are dropped in (see README); Noto Sans Thai covers Thai until
 * then. The three Latin faces contain no Thai glyphs whatsoever, so a
 * Thai family in the stack is required, not a nicety.
 */
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  // 700 is the CI heading weight; 500/600 carry sub-headings and labels.
  weight: ["500", "600", "700"],
  variable: "--font-jakarta",
  display: "swap",
});

// Numbers only — tabular figures for money and metrics, per CI 3.3.
const ibmPlexSans = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-plex-sans",
  display: "swap",
});

const notoSansThai = Noto_Sans_Thai({
  subsets: ["thai"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-noto-thai",
  display: "swap",
});

export const metadata: Metadata = {
  title: "HIVE — AI Business Operating System",
  description: "One ledger, one board of AI advisors, every function of your business.",
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const locale = await getLocale();
  return (
    <html
      lang={locale}
      suppressHydrationWarning
      className={`${inter.variable} ${plusJakartaSans.variable} ${ibmPlexSans.variable} ${notoSansThai.variable}`}
    >
      <body className="antialiased">{children}</body>
    </html>
  );
}
