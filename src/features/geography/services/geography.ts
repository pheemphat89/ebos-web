import "server-only";
import data from "../data/thailand.json";
import type { District, Province, Subdistrict } from "../types/geography";

/**
 * Complete Thai geography: 77 provinces, 928 districts, 7,436 subdistricts,
 * each with its postcode.
 *
 * Server-only on purpose. The dataset is ~600 KB; shipping it to the
 * browser to populate three selects would cost more than the entire rest
 * of the application bundle. The client asks /api/geography for one level
 * at a time instead, which is at most a few kilobytes per request.
 *
 * The data is static reference material, not business records, so it does
 * not belong in Postgres: it never changes as a result of anything the
 * company does, and putting it there would mean a network round-trip and
 * an RLS policy to read a list of province names.
 */

const PROVINCES = data as Province[];

export function listProvinces(): { th: string; en: string }[] {
  return PROVINCES.map((p) => ({ th: p.th, en: p.en }));
}

function findProvince(name: string): Province | undefined {
  // Matched on either language so a Thai-entered address still resolves
  // when the UI is in English, and vice versa.
  return PROVINCES.find((p) => p.th === name || p.en === name);
}

function findDistrict(province: string, name: string): District | undefined {
  return findProvince(province)?.d.find((d) => d.th === name || d.en === name);
}

export function listDistricts(province: string): { th: string; en: string }[] {
  return (findProvince(province)?.d ?? []).map((d) => ({ th: d.th, en: d.en }));
}

export function listSubdistricts(
  province: string,
  district: string
): { th: string; en: string; z: string }[] {
  return (findDistrict(province, district)?.s ?? []).map((s) => ({
    th: s.th,
    en: s.en,
    z: s.z,
  }));
}

/**
 * The postcode for a fully specified address.
 *
 * Returns null rather than a guess when the subdistrict is not found.
 * A wrong postcode is worse than a blank one: it produces a parcel that
 * ships confidently to the wrong sorting centre.
 */
export function findPostcode(
  province: string,
  district: string,
  subdistrict: string
): string | null {
  const sub: Subdistrict | undefined = findDistrict(province, district)?.s.find(
    (s) => s.th === subdistrict || s.en === subdistrict
  );
  return sub?.z ?? null;
}

/** True when the four parts describe a real Thai address. Used by CSV import. */
export function isValidAddress(
  province: string,
  district: string,
  subdistrict: string,
  postcode: string
): boolean {
  return findPostcode(province, district, subdistrict) === postcode;
}
