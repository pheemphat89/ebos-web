import { redirect } from "next/navigation";

/**
 * The product starts at the dashboard. A marketing landing page will
 * eventually live here; until one exists, sending visitors straight to
 * the app is more useful than an empty splash.
 */
export default function RootPage() {
  redirect("/dashboard");
}
