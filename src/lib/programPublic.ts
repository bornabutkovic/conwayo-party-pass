// Client for the public "program-public" edge function (abstract submission and
// speaker file upload). All data access for these pages goes through it.

export const PROGRAM_FILES_BUCKET = "program-files";
export const TALK_FILE_EXTENSIONS = ["pdf", "ppt", "pptx", "key"] as const;
export const TALK_FILE_MAX_BYTES = 50 * 1024 * 1024;
export const ABSTRACT_TITLE_MAX = 300;
export const ABSTRACT_AUTHORS_MAX = 1000;

export type Lang = "hr" | "en";

export interface AbstractInfo {
  event_name: string;
  max_chars: number;
  deadline: string | null;
  types?: AbstractTypeConfig[];
  blind_review?: boolean;
  sections?: AbstractSection[];
}

export interface AbstractTypeConfig {
  key: string;
  limit: number;
  unit: "words" | "chars";
}

export interface AbstractSection {
  name: string;
  topics: string[];
}

/** Abstract types and the headings of their parts. Keys match the "program-public" function. */
export const ABSTRACT_TYPES: Record<string, { hr: string; en: string; parts: { hr: string; en: string }[] }> = {
  standard: { hr: "Sažetak u jednom polju", en: "Single-field abstract", parts: [{ hr: "Tekst sažetka", en: "Abstract text" }] },
  imrad: {
    hr: "Znanstveni rad",
    en: "Research abstract",
    parts: [
      { hr: "Uvod", en: "Background" },
      { hr: "Metode", en: "Methods" },
      { hr: "Rezultati", en: "Results" },
      { hr: "Zaključak", en: "Conclusion" },
    ],
  },
  case: {
    hr: "Prikaz slučaja",
    en: "Case report",
    parts: [
      { hr: "Uvod", en: "Background" },
      { hr: "Prikaz slučaja", en: "Case" },
      { hr: "Zaključak", en: "Conclusion" },
    ],
  },
  invited: { hr: "Pozvano predavanje", en: "Invited lecture", parts: [{ hr: "Tekst sažetka", en: "Abstract text" }] },
};

export const countWords = (s: string) => (s.trim() ? s.trim().split(/\s+/).length : 0);

export const abstractSize = (parts: string[], unit: AbstractTypeConfig["unit"]) =>
  parts.reduce((n, p) => n + (unit === "words" ? countWords(p) : p.trim().length), 0);

export interface TalkInfo {
  event_name: string;
  title: string | null;
  speaker_name: string | null;
  file_name: string | null;
  uploaded_at: string | null;
  deadline: string | null;
  closed: boolean;
}

export class ProgramPublicError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

const ENDPOINT = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/program-public`;
const KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string;

async function call<T>(init: { query?: Record<string, string>; body?: unknown }): Promise<T> {
  const url = init.query ? `${ENDPOINT}?${new URLSearchParams(init.query).toString()}` : ENDPOINT;
  let res: Response;
  try {
    res = await fetch(url, {
      method: init.body === undefined ? "GET" : "POST",
      headers: {
        apikey: KEY,
        Authorization: `Bearer ${KEY}`,
        ...(init.body === undefined ? {} : { "Content-Type": "application/json" }),
      },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
    });
  } catch {
    throw new ProgramPublicError(0, "");
  }
  let data: any = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  if (!res.ok) {
    throw new ProgramPublicError(res.status, typeof data?.error === "string" ? data.error : "");
  }
  return data as T;
}

export const getAbstractInfo = (slug: string) => call<AbstractInfo>({ query: { slug } });
export const getTalkInfo = (token: string) => call<TalkInfo>({ query: { token } });

export interface AbstractSubmission {
  slug: string;
  title: string;
  authors: string;
  body: string;
  presentation_type: "oral" | "poster";
  presenter_name: string;
  presenter_email: string;
  website: string;
  abstract_type?: string;
  parts?: string[];
  section?: string;
  topic?: string;
  lang?: Lang;
}

export const submitAbstract = (s: AbstractSubmission) =>
  call<unknown>({ body: { action: "submit_abstract", ...s, privacy_accepted: true } });

export const requestTalkUploadUrl = (token: string, file: { name: string; size: number }) =>
  call<{ path: string; upload_token: string }>({
    body: { action: "upload_url", token, file_name: file.name, file_size: file.size },
  });

export const confirmTalkUpload = (token: string, path: string, file_name: string) =>
  call<unknown>({ body: { action: "confirm", token, path, file_name } });

/** Why a presentation file cannot be uploaded, or null when it is allowed. */
export function talkFileError(file: { name: string; size: number }, lang: Lang): string | null {
  const ext = file.name.includes(".") ? file.name.split(".").pop()!.toLowerCase() : "";
  if (!(TALK_FILE_EXTENSIONS as readonly string[]).includes(ext)) {
    return lang === "en"
      ? "Only PDF, PPT, PPTX and KEY files are allowed."
      : "Dopuštene su samo datoteke PDF, PPT, PPTX i KEY.";
  }
  if (file.size > TALK_FILE_MAX_BYTES) {
    return lang === "en" ? "The file is larger than 50 MB." : "Datoteka je veća od 50 MB.";
  }
  if (file.size <= 0) {
    return lang === "en" ? "The file is empty." : "Datoteka je prazna.";
  }
  return null;
}

export type AbstractField =
  | "title"
  | "authors"
  | "body"
  | "presentation_type"
  | "presenter_name"
  | "presenter_email"
  | "privacy";

export interface AbstractDraft {
  title: string;
  authors: string;
  body: string;
  presentation_type: string;
  presenter_name: string;
  presenter_email: string;
  privacy_accepted: boolean;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Field errors of an abstract before it is sent; empty when it can be sent. */
export function abstractErrors(d: AbstractDraft, maxChars: number, lang: Lang): Partial<Record<AbstractField, string>> {
  const en = lang === "en";
  const required = en ? "This field is required." : "Ovo polje je obavezno.";
  const tooLong = (n: number) => (en ? `Maximum ${n} characters.` : `Najviše ${n} znakova.`);
  const e: Partial<Record<AbstractField, string>> = {};
  if (!d.title.trim()) e.title = required;
  else if (d.title.length > ABSTRACT_TITLE_MAX) e.title = tooLong(ABSTRACT_TITLE_MAX);
  if (!d.authors.trim()) e.authors = required;
  else if (d.authors.length > ABSTRACT_AUTHORS_MAX) e.authors = tooLong(ABSTRACT_AUTHORS_MAX);
  if (!d.body.trim()) e.body = required;
  else if (d.body.length > maxChars) e.body = tooLong(maxChars);
  if (d.presentation_type !== "oral" && d.presentation_type !== "poster") {
    e.presentation_type = en ? "Choose oral or poster." : "Odaberite usmeno ili poster.";
  }
  if (!d.presenter_name.trim()) e.presenter_name = required;
  if (!EMAIL_RE.test(d.presenter_email.trim())) {
    e.presenter_email = en ? "Enter a valid e-mail address." : "Unesite ispravnu e-mail adresu.";
  }
  if (!d.privacy_accepted) {
    e.privacy = en ? "Please confirm this statement to continue." : "Za nastavak potvrdite ovu izjavu.";
  }
  return e;
}

export function formatProgramDate(iso: string | null | undefined, lang: Lang): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString(lang === "en" ? "en-GB" : "hr-HR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
