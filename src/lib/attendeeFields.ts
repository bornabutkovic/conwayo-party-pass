// Per-event configurable attendee fields — shared by every registration form.
// Source of truth: events.required_attendee_fields (predefined keys) and
// events.attendee_field_defs (custom fields). The create-order edge function
// mirrors these rules server-side.

export type AttendeeFieldType = "text" | "select" | "phone" | "email" | "oib";

export interface AttendeeField {
  key: string;
  label: { hr: string; en: string };
  type: AttendeeFieldType;
  required: boolean;
  options?: string[];
  predefined: boolean;
}

export type FieldError = { hr: string; en: string };

const CORE_KEYS = ["first_name", "last_name", "email"];
const FIELD_TYPES: AttendeeFieldType[] = ["text", "select", "phone", "email", "oib"];

export const PREDEFINED_ATTENDEE_FIELDS: Record<
  "phone" | "oib" | "specialty" | "institution",
  { label: { hr: string; en: string }; type: AttendeeFieldType }
> = {
  phone: { label: { hr: "Telefon", en: "Phone" }, type: "phone" },
  oib: { label: { hr: "OIB", en: "Tax ID (OIB)" }, type: "oib" },
  specialty: { label: { hr: "Specijalnost", en: "Specialty" }, type: "text" },
  institution: { label: { hr: "Ustanova", en: "Institution" }, type: "text" },
};

type EventLike = { required_attendee_fields?: unknown; attendee_field_defs?: unknown } | null | undefined;

/** Croatian OIB checksum (ISO 7064 MOD 11,10). */
export function isValidHrOib(oib: string): boolean {
  if (!/^\d{11}$/.test(oib)) return false;
  let a = 10;
  for (let i = 0; i < 10; i++) {
    a = (a + Number(oib[i])) % 10;
    if (a === 0) a = 10;
    a = (a * 2) % 11;
  }
  const check = (11 - a) % 10;
  return check === Number(oib[10]);
}

/** Valid custom fields from events.attendee_field_defs; malformed entries are ignored. */
export function getCustomAttendeeFields(event: EventLike): AttendeeField[] {
  const defs = event?.attendee_field_defs;
  if (!Array.isArray(defs)) return [];
  const seen = new Set<string>();
  const out: AttendeeField[] = [];
  for (const raw of defs) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) continue;
    const d = raw as Record<string, unknown>;
    const key = typeof d.key === "string" ? d.key.trim() : "";
    if (!key || key.length > 100) continue;
    if (CORE_KEYS.includes(key) || key in PREDEFINED_ATTENDEE_FIELDS || seen.has(key)) continue;
    const type = d.type as AttendeeFieldType;
    if (!FIELD_TYPES.includes(type)) continue;
    let hr = "";
    let en = "";
    if (typeof d.label === "string") {
      hr = en = d.label.trim();
    } else if (d.label && typeof d.label === "object") {
      const l = d.label as Record<string, unknown>;
      hr = typeof l.hr === "string" ? l.hr.trim() : "";
      en = typeof l.en === "string" ? l.en.trim() : "";
    }
    if (!hr && !en) continue;
    let options: string[] | undefined;
    if (type === "select") {
      options = Array.isArray(d.options)
        ? [...new Set(d.options.filter((o): o is string => typeof o === "string").map((o) => o.trim()).filter(Boolean))]
        : [];
      if (options.length === 0) continue;
    }
    seen.add(key);
    out.push({ key, label: { hr: hr || en, en: en || hr }, type, required: d.required === true, options, predefined: false });
  }
  return out;
}

/** Ordered per-attendee extra fields: configured predefined keys (minus name/email), then custom fields. */
export function getExtraAttendeeFields(event: EventLike): AttendeeField[] {
  const configured = Array.isArray(event?.required_attendee_fields) ? (event!.required_attendee_fields as unknown[]) : [];
  const predefined: AttendeeField[] = [];
  for (const k of configured) {
    if (typeof k !== "string" || !(k in PREDEFINED_ATTENDEE_FIELDS)) continue;
    if (predefined.some((f) => f.key === k)) continue;
    const def = PREDEFINED_ATTENDEE_FIELDS[k as keyof typeof PREDEFINED_ATTENDEE_FIELDS];
    predefined.push({ key: k, label: def.label, type: def.type, required: true, predefined: true });
  }
  return [...predefined, ...getCustomAttendeeFields(event)];
}

const EMAIL_RE = /^[^@\s,;]+@[^@\s,;]+\.[^@\s,;]+$/;
const PHONE_RE = /^[\d+ ]{6,20}$/;

/** Returns null when the value is acceptable, otherwise a bilingual error. */
export function validateAttendeeFieldValue(field: AttendeeField, value: string | null | undefined): FieldError | null {
  const v = (value ?? "").trim();
  if (!v) return field.required ? { hr: "Obavezno polje", en: "Required" } : null;
  switch (field.type) {
    case "oib":
      return isValidHrOib(v) ? null : { hr: "Neispravan OIB", en: "Invalid OIB" };
    case "email":
      return EMAIL_RE.test(v) ? null : { hr: "Neispravan e-mail", en: "Invalid email" };
    case "phone":
      return PHONE_RE.test(v) && /\d/.test(v) ? null : { hr: "Neispravan broj telefona", en: "Invalid phone number" };
    case "select":
      return (field.options ?? []).includes(v) ? null : { hr: "Odaberite jednu od ponuđenih opcija", en: "Choose one of the options" };
    default:
      return v.length <= 200 ? null : { hr: "Najviše 200 znakova", en: "Maximum 200 characters" };
  }
}

/** Splits collected values into the attendee columns and the custom_fields object. */
export function buildAttendeePayload(values: Record<string, string> | null | undefined, fields: AttendeeField[]) {
  const get = (k: string) => (values?.[k] ?? "").trim() || null;
  const custom_fields: Record<string, string> = {};
  for (const f of fields) {
    if (f.predefined) continue;
    const v = get(f.key);
    if (v) custom_fields[f.key] = v;
  }
  return { oib: get("oib"), institution: get("institution"), specialty: get("specialty"), phone: get("phone"), custom_fields };
}
