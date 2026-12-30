// Client for the public "program-review" edge function. A reviewer is identified by the secret link only.
const ENDPOINT = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/program-review`;
const KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string;

export type Recommendation = "oral" | "poster" | "reject";

export interface ReviewItem {
  id: string;
  title: string;
  body: string;
  section: string | null;
  topic: string | null;
  presentation_type: string;
  score: number | null;
  recommendation: Recommendation | null;
  comment: string | null;
  conflict: boolean;
  submitted_at: string | null;
}

export interface ReviewInfo {
  event_name: string;
  reviewer_name: string;
  lang: "hr" | "en";
  deadline: string | null;
  closed: boolean;
  items: ReviewItem[];
}

export interface ReviewInput {
  review_id: string;
  score: number | null;
  recommendation: Recommendation | null;
  comment: string;
  conflict: boolean;
}

export class ReviewError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function call<T>(url: string, body?: unknown): Promise<T> {
  const res = await fetch(url, {
    method: body === undefined ? "GET" : "POST",
    headers: {
      apikey: KEY,
      Authorization: `Bearer ${KEY}`,
      ...(body === undefined ? {} : { "Content-Type": "application/json" }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data: any = await res.json().catch(() => null);
  if (!res.ok) throw new ReviewError(res.status, typeof data?.error === "string" ? data.error : "");
  return data as T;
}

export const getReviews = (token: string) => call<ReviewInfo>(`${ENDPOINT}?${new URLSearchParams({ token })}`);
export const saveReview = (token: string, input: ReviewInput) => call<unknown>(ENDPOINT, { token, ...input });
