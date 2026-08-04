import type { Metadata } from "next";
import { Inter, Plus_Jakarta_Sans, IBM_Plex_Mono, Noto_Sans_Thai } from "next/font/google";
import { getLocale } from "@/lib/i18n/locale";
import "./globals.css";

// Design tokens in globals.css reference these four families by CSS
// variable — loading them here (once, at the root) is what actually makes
// --font-sans / --font-display / --font-mono resolve to real typefaces
// instead of falling back to the OS default. Inter/Plus Jakarta Sans/IBM
// Plex Mono have NO Thai glyphs at all (Latin-only), so with Thai as the
// default locale, Noto Sans Thai is added to the stack as a fallback the
// browser uses automatically for any character the primary font lacks —
// see globals.css where it's appended after each Latin font.
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-jakarta",
  display: "swap",
});
const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-plex-mono",
  display: "swap",
});
const notoSansThai = Noto_Sans_Thai({
  subsets: ["thai"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-noto-thai",
  display: "swap",
});

export const metadata: Metadata = {
  title: "EBOS — Enterprise Business Operating System",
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
      className={`${inter.variable} ${plusJakartaSans.variable} ${ibmPlexMono.variable} ${notoSansThai.variable}`}
    >
      <body className="antialiased">{children}</body>
    </html>
  );
}
