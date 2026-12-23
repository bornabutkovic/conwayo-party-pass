// Per-event configurable attendee fields — shared by every registration form.
// Source of truth: events.required_attendee_fields (predefined keys) and
// events.attendee_field_defs (custom fields). The create-order edge function
// mirrors these rules server-side.

export type AttendeeFieldType = "text" | "select" | "phone" | "email" | "oib" | "file";

/** Condition under which a custom field is shown: another field's value, or the attendee's ticket tier. */
export type AttendeeFieldShowIf = { key: string; equals: string } | { tier_ids: string[] };
export type AttendeeFieldNote = { equals: string; hr: string; en: string };

export interface AttendeeField {
  key: string;
  label: { hr: string; en: string };
  type: AttendeeFieldType;
  required: boolean;
  options?: string[];
  predefined: boolean;
  /** Only custom fields: render, validate and save the field only while this holds. */
  showIf?: AttendeeFieldShowIf;
  /** Only custom fields: text shown under the field while its value equals `equals`. */
  notes?: AttendeeFieldNote[];
}

export type FieldError = { hr: string; en: string };

const CORE_KEYS = ["first_name", "last_name", "email"];
const FIELD_TYPES: AttendeeFieldType[] = ["text", "select", "phone", "email", "oib", "file"];

// ── Uploaded documents (type "file") ──
export const REGISTRATION_FILES_BUCKET = "registration-files";
export const REGISTRATION_FILE_MAX_BYTES = 5 * 1024 * 1024;
const FILE_EXT_BY_MIME: Record<string, string> = { "application/pdf": "pdf", "image/jpeg": "jpg", "image/png": "png" };
const FILE_PATH_RE = /^[0-9a-f-]{36}\/[0-9a-f-]{36}\.(pdf|jpg|jpeg|png)$/;

/** Extension to store an upload under, or null when the file type is not accepted. */
export function registrationFileExtension(file: { name: string; type: string }): string | null {
  const byMime = FILE_EXT_BY_MIME[file.type];
  if (byMime) return byMime;
  const ext = file.type ? "" : (file.name.split(".").pop() ?? "").toLowerCase();
  return ["pdf", "jpg", "jpeg", "png"].includes(ext) ? ext : null;
}

/** Why a chosen file cannot be uploaded, or null when it can. */
export function registrationFileError(file: { name: string; type: string; size: number }): FieldError | null {
  if (!registrationFileExtension(file)) {
    return { hr: "Dopušteni su samo PDF, JPG i PNG dokumenti.", en: "Only PDF, JPG and PNG documents are allowed." };
  }
  if (file.size > REGISTRATION_FILE_MAX_BYTES) {
    return { hr: "Dokument je prevelik. Najveća dopuštena veličina je 5 MB.", en: "The document is too large. The maximum size is 5 MB." };
  }
  return null;
}

function parseShowIf(raw: unknown): AttendeeFieldShowIf | undefined {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return undefined;
  const s = raw as Record<string, unknown>;
  if (Array.isArray(s.tier_ids)) {
    const ids = s.tier_ids.filter((t): t is string => typeof t === "string" && !!t.trim()).map((t) => t.trim());
    return ids.length > 0 ? { tier_ids: ids } : undefined;
  }
  const key = typeof s.key === "string" ? s.key.trim() : "";
  if (!key || !["string", "number", "boolean"].includes(typeof s.equals)) return undefined;
  return { key, equals: String(s.equals).trim() };
}

function parseNotes(raw: unknown): AttendeeFieldNote[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const out: AttendeeFieldNote[] = [];
  for (const n of raw) {
    if (!n || typeof n !== "object") continue;
    const r = n as Record<string, unknown>;
    if (!["string", "number", "boolean"].includes(typeof r.equals)) continue;
    const hr = typeof r.hr === "string" ? r.hr.trim() : "";
    const en = typeof r.en === "string" ? r.en.trim() : "";
    if (!hr && !en) continue;
    out.push({ equals: String(r.equals).trim(), hr: hr || en, en: en || hr });
  }
  return out.length > 0 ? out : undefined;
}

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
    const showIf = parseShowIf(d.show_if);
    const notes = parseNotes(d.notes);
    out.push({
      key, label: { hr: hr || en, en: en || hr }, type, required: d.required === true, options, predefined: false,
      ...(showIf ? { showIf } : {}),
      ...(notes ? { notes } : {}),
    });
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

/**
 * Fields that apply to one attendee: a field with a condition is kept only while the condition holds
 * (the other field is itself shown and has the expected value, or the attendee has one of the ticket tiers).
 */
export function visibleAttendeeFields(
  fields: AttendeeField[],
  values: Record<string, string> | null | undefined,
  tierIds: string | Array<string | null | undefined> | null | undefined,
): AttendeeField[] {
  const tiers = (Array.isArray(tierIds) ? tierIds : [tierIds]).filter((t): t is string => !!t);
  const byKey = new Map(fields.map((f) => [f.key, f]));
  const memo = new Map<string, boolean>();
  const shown = (f: AttendeeField, trail: string[]): boolean => {
    if (!f.showIf) return true;
    if (memo.has(f.key)) return memo.get(f.key)!;
    let ok: boolean;
    if ("tier_ids" in f.showIf) {
      ok = f.showIf.tier_ids.some((t) => tiers.includes(t));
    } else {
      const other = byKey.get(f.showIf.key);
      ok = !!other && !trail.includes(other.key) && shown(other, [...trail, f.key])
        && (values?.[other.key] ?? "").trim() === f.showIf.equals;
    }
    memo.set(f.key, ok);
    return ok;
  };
  return fields.filter((f) => shown(f, []));
}

/** Note to show under a field for its current value, or null. */
export function attendeeFieldNote(field: AttendeeField, value: string | null | undefined, lang: "hr" | "en"): string | null {
  const v = (value ?? "").trim();
  if (!v || !field.notes) return null;
  const note = field.notes.find((n) => n.equals === v);
  return note ? note[lang] || note.hr : null;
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
    case "file":
      return FILE_PATH_RE.test(v) ? null : { hr: "Dokument nije ispravno učitan. Učitajte ga ponovno.", en: "The document was not uploaded correctly. Please upload it again." };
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
