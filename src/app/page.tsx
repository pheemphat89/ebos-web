import { SiteNav } from "@/features/marketing/components/site-nav";
import { Hero } from "@/features/marketing/components/hero";
import { HowItWorks } from "@/features/marketing/components/how-it-works";
import { BoardPreview } from "@/features/marketing/components/board-preview";
import { ModulesPreview } from "@/features/marketing/components/modules-preview";
import { PricingSection } from "@/features/marketing/components/pricing-section";
import { FinalCta } from "@/features/marketing/components/final-cta";
import { SiteFooter } from "@/features/marketing/components/site-footer";
import { getDictionary, getLocale } from "@/lib/i18n/locale";

// The product (dashboard, login, etc.) is deliberately light and neutral —
// see globals.css. The public marketing site takes the fuller dark/gold
// brand expression instead; this page opts into that with the `dark`
// class rather than defining a second token set.
export default async function MarketingPage() {
  const [dict, locale] = await Promise.all([getDictionary(), getLocale()]);

  return (
    <div className="dark min-h-screen bg-[var(--color-canvas)]">
      <SiteNav dict={dict} />
      <Hero dict={dict} />
      <HowItWorks dict={dict} />
      <BoardPreview dict={dict} locale={locale} />
      <ModulesPreview dict={dict} locale={locale} />
      <PricingSection dict={dict} locale={locale} />
      <FinalCta dict={dict} />
      <SiteFooter dict={dict} />
    </div>
  );
}
