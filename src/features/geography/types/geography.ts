/**
 * Thai administrative geography — province > district > subdistrict > postcode.
 *
 * Shape mirrors data/thailand.json exactly. The keys are one and two
 * letters because the file carries 7,436 subdistricts and readable keys
 * would add roughly 250 KB of repeated property names to a payload whose
 * only job is to fill three dropdowns.
 */

export interface Subdistrict {
  /** Official subdistrict (tambon) code. */
  c: number;
  /** Thai name. */
  th: string;
  /** Romanised name. */
  en: string;
  /** Postcode. Kept as a string — it is an identifier, not a quantity, and 01xxx must keep its leading zero. */
  z: string;
}

export interface District {
  c: number;
  th: string;
  en: string;
  s: Subdistrict[];
}

export interface Province {
  c: number;
  th: string;
  en: string;
  d: District[];
}

/** What the picker sends back once all four levels are chosen. */
export interface ThaiAddress {
  province: string;
  district: string;
  subdistrict: string;
  postcode: string;
}
