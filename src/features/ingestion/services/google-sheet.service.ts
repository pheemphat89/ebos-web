import "server-only";
import { parseCsv } from "@/lib/csv";

/**
 * Google Sheets ingestion via the sheet's "Publish to web → CSV" link.
 *
 * Deliberately not the Sheets API: that needs a Google Cloud OAuth consent
 * screen and a token refresh cycle per company, which is a lot of moving
 * parts for a first version. A published CSV link needs no credentials at
 * all, so this works the moment a user pastes a URL.
 *
 * The trade-off is real and must be surfaced in the UI: publishing a sheet
 * makes it readable by anyone holding the link. Sheets containing personal
 * customer data should use manual export + CSV upload instead.
 */

const MAX_BYTES = 5 * 1024 * 1024;
const TIMEOUT_MS = 15_000;

/**
 * Only https://docs.google.com is accepted.
 *
 * This is a security boundary, not a convenience check: the server fetches
 * this URL, so an unvalidated value would let a tenant point it at cloud
 * metadata endpoints or internal services (SSRF). Pinning the host to
 * Google's published-document domain removes that class of attack, and
 * costs nothing since a Google Sheets connector has no reason to reach
 * anywhere else.
 */
export function validateSheetUrl(raw: string): { url: string } | { error: string } {
  let parsed: URL;
  try {
    parsed = new URL(raw.trim());
  } catch {
    return { error: "That does not look like a URL." };
  }

  if (parsed.protocol !== "https:") return { error: "The link must start with https://" };
  if (parsed.hostname !== "docs.google.com") {
    return { error: "The link must be a docs.google.com published-sheet URL." };
  }
  if (!parsed.searchParams.get("output")?.includes("csv") && !parsed.pathname.endsWith("/pub")) {
    return {
      error:
        "Use the CSV publish link: in Google Sheets choose File → Share → Publish to web, pick the tab, select Comma-separated values (.csv), then copy the link.",
    };
  }

  return { url: parsed.toString() };
}

export async function fetchSheetRows(url: string): Promise<Record<string, string>[]> {
  const validated = validateSheetUrl(url);
  if ("error" in validated) throw new Error(validated.error);

  let response: Response;
  try {
    response = await fetch(validated.url, {
      redirect: "follow",
      signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: { Accept: "text/csv,text/plain" },
      cache: "no-store",
    });
  } catch (e) {
    if (e instanceof Error && e.name === "TimeoutError") {
      throw new Error("Google Sheets did not respond within 15 seconds.");
    }
    throw new Error("Could not reach Google Sheets.");
  }

  if (!response.ok) {
    if (response.status === 404) {
      throw new Error("Google returned 404 — check the sheet is still published to the web.");
    }
    throw new Error(`Google Sheets returned ${response.status}.`);
  }

  const text = await response.text();
  if (text.length > MAX_BYTES) throw new Error("That sheet is larger than the 5 MB limit.");

  // A sheet that has been unpublished or made private serves an HTML
  // sign-in page with a 200, so content sniffing is the only reliable
  // way to catch it.
  if (text.trimStart().toLowerCase().startsWith("<!doctype html") || text.trimStart().startsWith("<html")) {
    throw new Error("That link returned a web page rather than CSV — re-publish the sheet as Comma-separated values.");
  }

  const parsed = parseCsv(text);
  if ("error" in parsed) throw new Error(parsed.error);
  return parsed.records;
}
