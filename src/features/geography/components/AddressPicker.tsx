"use client";

import { useEffect, useState } from "react";
import type { Lang } from "@/lib/i18n";

interface Option {
  th: string;
  en: string;
  z?: string;
}

interface Props {
  lang: Lang;
  /** Field name prefix, so the same picker can serve shipping and billing. */
  prefix?: string;
  required?: boolean;
  initial?: {
    province?: string;
    district?: string;
    subdistrict?: string;
    postcode?: string;
  };
}

/**
 * Province > District > Subdistrict > Postcode, Thailand only.
 *
 * Each level loads only after the one above it is chosen, and choosing a
 * level clears everything below it. That clearing is the whole point: a
 * stale district left over from a previous province produces an address
 * that passes every field-level validation and does not exist.
 *
 * Postcode is derived, never typed. It is a function of the subdistrict,
 * and the one thing a human keying it in adds is the opportunity to get
 * it wrong.
 */
export function AddressPicker({ lang, prefix = "ship", required, initial }: Props) {
  const th = lang === "th";
  const label = (o: Option) => (th ? o.th : o.en);

  const [provinces, setProvinces] = useState<Option[]>([]);
  const [districts, setDistricts] = useState<Option[]>([]);
  const [subdistricts, setSubdistricts] = useState<Option[]>([]);

  const [province, setProvince] = useState(initial?.province ?? "");
  const [district, setDistrict] = useState(initial?.district ?? "");
  const [subdistrict, setSubdistrict] = useState(initial?.subdistrict ?? "");
  const [postcode, setPostcode] = useState(initial?.postcode ?? "");

  /**
   * Re-labels a prefilled value into the language currently on screen.
   *
   * Addresses are stored in whichever language they were entered in,
   * usually Thai. A <select> matches its options by value, so a stored
   * "กรุงเทพมหานคร" matches nothing while the UI is in English: the
   * dropdown renders EMPTY even though a postcode sits filled in beside
   * it. That is the worst of both states — it looks like a partly
   * completed address and submits as a postcode with no province.
   *
   * Matching on either language and storing back the current label keeps
   * the four fields describing one place, whichever language you loaded.
   */
  const reconcile = (value: string, options: Option[]): string => {
    if (!value) return "";
    const hit = options.find((o) => o.th === value || o.en === value);
    return hit ? label(hit) : "";
  };

  useEffect(() => {
    let cancelled = false;
    fetch("/api/geography")
      .then((r) => r.json())
      .then((d: Option[]) => {
        if (cancelled) return;
        setProvinces(d);
        setProvince((current) => reconcile(current, d));
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [th]);

  // The empty case is handled by the change handlers below, which clear the
  // dependent lists as they clear the dependent values. Doing it here
  // instead would be a setState in an effect body — a second render pass
  // to reach a state the handler already knew about.
  useEffect(() => {
    if (!province) return;
    let cancelled = false;
    fetch(`/api/geography?province=${encodeURIComponent(province)}`)
      .then((r) => r.json())
      .then((d: Option[]) => {
        if (cancelled) return;
        setDistricts(d);
        setDistrict((current) => reconcile(current, d));
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [province, th]);

  useEffect(() => {
    if (!province || !district) return;
    let cancelled = false;
    fetch(
      `/api/geography?province=${encodeURIComponent(province)}&district=${encodeURIComponent(district)}`
    )
      .then((r) => r.json())
      .then((d: Option[]) => {
        if (cancelled) return;
        setSubdistricts(d);
        // Computed outside the updater: a state updater must stay pure,
        // and React may call it twice in development.
        const next = reconcile(subdistrict, d);
        setSubdistrict(next);
        // The postcode is re-derived rather than carried over from the
        // prefill. It is a function of the subdistrict, and the value
        // stored on an old customer row may predate a boundary change.
        setPostcode(next ? (d.find((o) => label(o) === next)?.z ?? "") : "");
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
    // `subdistrict` is read to re-label it, not to trigger the fetch —
    // including it here would refetch on every pick.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [province, district, th]);

  /**
   * Choosing a level clears every level below it, options included.
   *
   * That clearing is the whole point of the cascade. A district left over
   * from the previously selected province passes every field-level check
   * and describes an address that does not exist.
   */
  const onProvince = (value: string) => {
    setProvince(value);
    setDistrict("");
    setSubdistrict("");
    setPostcode("");
    setDistricts([]);
    setSubdistricts([]);
  };

  const onDistrict = (value: string) => {
    setDistrict(value);
    setSubdistrict("");
    setPostcode("");
    setSubdistricts([]);
  };

  const onSubdistrict = (value: string) => {
    setSubdistrict(value);
    setPostcode(subdistricts.find((s) => (th ? s.th : s.en) === value)?.z ?? "");
  };

  const star = required ? <span className="ml-0.5 text-[#dc2626]">*</span> : null;

  return (
    <>
      <Field label={th ? "จังหวัด" : "Province"} star={star}>
        <select
          name={`${prefix}_province`}
          value={province}
          required={required}
          onChange={(e) => onProvince(e.target.value)}
          className="field-input"
        >
          <option value="">{th ? "เลือกจังหวัด" : "Select province"}</option>
          {provinces.map((p) => (
            <option key={p.th} value={label(p)}>
              {label(p)}
            </option>
          ))}
        </select>
      </Field>

      <Field label={th ? "อำเภอ / เขต" : "District"} star={star}>
        <select
          name={`${prefix}_district`}
          value={district}
          required={required}
          disabled={!province}
          onChange={(e) => onDistrict(e.target.value)}
          className="field-input"
        >
          <option value="">
            {!province
              ? th
                ? "เลือกจังหวัดก่อน"
                : "Choose a province first"
              : th
                ? "เลือกอำเภอ"
                : "Select district"}
          </option>
          {districts.map((d) => (
            <option key={d.th} value={label(d)}>
              {label(d)}
            </option>
          ))}
        </select>
      </Field>

      <Field label={th ? "ตำบล / แขวง" : "Subdistrict"} star={star}>
        <select
          name={`${prefix}_subdistrict`}
          value={subdistrict}
          required={required}
          disabled={!district}
          onChange={(e) => onSubdistrict(e.target.value)}
          className="field-input"
        >
          <option value="">
            {!district
              ? th
                ? "เลือกอำเภอก่อน"
                : "Choose a district first"
              : th
                ? "เลือกตำบล"
                : "Select subdistrict"}
          </option>
          {subdistricts.map((s) => (
            <option key={`${s.th}-${s.z}`} value={label(s)}>
              {label(s)}
            </option>
          ))}
        </select>
      </Field>

      <Field label={th ? "รหัสไปรษณีย์" : "Postcode"}>
        <input
          type="text"
          name={`${prefix}_postcode`}
          value={postcode}
          readOnly
          placeholder={th ? "เติมอัตโนมัติ" : "Filled automatically"}
          className="field-input"
          // Read-only rather than disabled: a disabled input is not
          // submitted with the form, and this value has to reach the server.
          aria-describedby={`${prefix}-postcode-help`}
        />
        <p id={`${prefix}-postcode-help`} className="mt-1 text-[11px] opacity-70">
          {th ? "มาจากตำบลที่เลือก" : "Derived from the selected subdistrict"}
        </p>
      </Field>
    </>
  );
}

function Field({
  label,
  star,
  children,
}: {
  label: string;
  star?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="block text-xs mb-1 font-medium" style={{ color: "var(--muted-foreground)" }}>
        {label}
        {star}
      </label>
      {children}
    </div>
  );
}
