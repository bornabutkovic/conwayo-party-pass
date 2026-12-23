// Accommodation offer helpers shared by the registration form (pure, no React).
// Source of truth is the acc_public_offer RPC; prices here are display-only.

export type AccBoard = "room_only" | "breakfast" | "half_board" | "full_board";
export type AccLang = "hr" | "en";

export interface AccRate {
  id: string;
  pool_id: string;
  occupancy: number;
  board: AccBoard | string;
  /** Per ROOM per night, VAT included. */
  price_per_night: number;
  translations?: Record<string, any> | null;
}

export interface AccNight {
  pool_id: string;
  /** YYYY-MM-DD */
  night: string;
  free: number;
}

export interface AccHotel {
  id: string;
  name: string;
  address: string | null;
  min_nights: number;
  booking_deadline: string | null;
  rates: AccRate[];
  nights: AccNight[];
}

/** What one attendee picked in the form. Empty strings = not chosen yet. */
export interface AccSelection {
  hotelId: string;
  rateId: string;
  checkIn: string;
  checkOut: string;
  secondGuestName: string;
  countryCode: string;
}

/** A room another attendee in the same form already holds. */
export interface AccPoolUse {
  poolId: string;
  checkIn: string;
  checkOut: string;
}

export interface AccResolved {
  hotel: AccHotel;
  rate: AccRate;
  nights: number;
  total: number;
}

export type AccSelectionError = "incomplete" | "min_nights" | "sold_out" | "not_offered";

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const DAY_MS = 86_400_000;
const toUtc = (iso: string) => Date.parse(`${iso}T00:00:00Z`);

export function addDays(iso: string, days: number): string {
  return new Date(toUtc(iso) + days * DAY_MS).toISOString().slice(0, 10);
}

/** Number of nights between two ISO dates; 0 when the range is not valid. */
export function nightsBetween(checkIn: string, checkOut: string): number {
  if (!ISO_DATE_RE.test(checkIn) || !ISO_DATE_RE.test(checkOut)) return 0;
  const n = Math.round((toUtc(checkOut) - toUtc(checkIn)) / DAY_MS);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

/** Normalises the RPC result; anything malformed yields no offer. */
export function parseAccommodationOffer(data: unknown): AccHotel[] {
  if (!Array.isArray(data)) return [];
  const hotels: AccHotel[] = [];
  for (const raw of data) {
    if (!raw || typeof raw !== "object") continue;
    const h = raw as Record<string, any>;
    if (typeof h.id !== "string" || typeof h.name !== "string") continue;
    const rates: AccRate[] = (Array.isArray(h.rates) ? h.rates : [])
      .filter((r: any) => r && typeof r.id === "string" && typeof r.pool_id === "string")
      .map((r: any) => ({
        id: r.id,
        pool_id: r.pool_id,
        occupancy: Number(r.occupancy) === 2 ? 2 : 1,
        board: String(r.board ?? "room_only"),
        price_per_night: Number(r.price_per_night) || 0,
        translations: r.translations ?? null,
      }));
    if (rates.length === 0) continue;
    const nights: AccNight[] = (Array.isArray(h.nights) ? h.nights : [])
      .filter((n: any) => n && typeof n.pool_id === "string" && ISO_DATE_RE.test(String(n.night)))
      .map((n: any) => ({ pool_id: n.pool_id, night: String(n.night), free: Math.max(0, Number(n.free) || 0) }));
    hotels.push({
      id: h.id,
      name: h.name,
      address: typeof h.address === "string" && h.address.trim() ? h.address : null,
      min_nights: Math.max(1, Number(h.min_nights) || 1),
      booking_deadline: typeof h.booking_deadline === "string" ? h.booking_deadline : null,
      rates,
      nights,
    });
  }
  return hotels;
}

/** Rooms left for one pool on one night after the other attendees' picks; null = night not offered. */
export function freeRooms(hotel: AccHotel, poolId: string, night: string, others: AccPoolUse[] = []): number | null {
  const row = hotel.nights.find(n => n.pool_id === poolId && n.night === night);
  if (!row) return null;
  const used = others.filter(o => o.poolId === poolId && o.checkIn <= night && night < o.checkOut).length;
  return Math.max(0, row.free - used);
}

function rangeProblem(hotel: AccHotel, poolId: string, checkIn: string, checkOut: string, others: AccPoolUse[]): "sold_out" | "not_offered" | null {
  const count = nightsBetween(checkIn, checkOut);
  let soldOut = false;
  for (let i = 0; i < count; i++) {
    const free = freeRooms(hotel, poolId, addDays(checkIn, i), others);
    if (free === null) return "not_offered";
    if (free <= 0) soldOut = true;
  }
  return soldOut ? "sold_out" : null;
}

/** Arrival dates for a room type: every offered night; disabled when no room is left that night. */
export function arrivalOptions(hotel: AccHotel, rate: AccRate, others: AccPoolUse[] = []): Array<{ date: string; disabled: boolean }> {
  return hotel.nights
    .filter(n => n.pool_id === rate.pool_id)
    .map(n => n.night)
    .sort()
    .map(date => ({ date, disabled: (freeRooms(hotel, rate.pool_id, date, others) ?? 0) <= 0 }));
}

/** Departure dates reachable from an arrival through consecutive offered nights. */
export function departureOptions(hotel: AccHotel, rate: AccRate, checkIn: string, others: AccPoolUse[] = []): Array<{ date: string; nights: number; disabled: boolean; reason: "min_nights" | "sold_out" | null }> {
  const out: Array<{ date: string; nights: number; disabled: boolean; reason: "min_nights" | "sold_out" | null }> = [];
  if (!ISO_DATE_RE.test(checkIn)) return out;
  let soldOut = false;
  for (let i = 0; i < 60; i++) {
    const free = freeRooms(hotel, rate.pool_id, addDays(checkIn, i), others);
    if (free === null) break;
    if (free <= 0) soldOut = true;
    const nights = i + 1;
    const reason = soldOut ? "sold_out" : nights < hotel.min_nights ? "min_nights" : null;
    out.push({ date: addDays(checkIn, nights), nights, disabled: reason !== null, reason });
  }
  return out;
}

/**
 * Whether a room type cannot be booked: with both dates chosen, any night in the range is full or not
 * offered; without dates, no run of min_nights consecutive nights has a room left.
 */
export function rateUnavailable(hotel: AccHotel, rate: AccRate, checkIn: string, checkOut: string, others: AccPoolUse[] = []): boolean {
  if (nightsBetween(checkIn, checkOut) > 0) return rangeProblem(hotel, rate.pool_id, checkIn, checkOut, others) !== null;
  const nights = hotel.nights.filter(n => n.pool_id === rate.pool_id).map(n => n.night).sort();
  let run = 0;
  let prev: string | null = null;
  for (const night of nights) {
    const free = freeRooms(hotel, rate.pool_id, night, others) ?? 0;
    run = free > 0 ? (prev && addDays(prev, 1) === night ? run + 1 : 1) : 0;
    prev = free > 0 ? night : null;
    if (run >= hotel.min_nights) return false;
  }
  return true;
}

/** Hotel, room type, nights and display total of a complete selection; null while anything is missing. */
export function resolveSelection(offer: AccHotel[], sel: AccSelection | null | undefined): AccResolved | null {
  if (!sel) return null;
  const hotel = offer.find(h => h.id === sel.hotelId);
  const rate = hotel?.rates.find(r => r.id === sel.rateId);
  const nights = nightsBetween(sel.checkIn, sel.checkOut);
  if (!hotel || !rate || nights <= 0) return null;
  return { hotel, rate, nights, total: Math.round(rate.price_per_night * nights * 100) / 100 };
}

/** Why a started selection cannot be submitted, or null when it can. */
export function selectionError(offer: AccHotel[], sel: AccSelection, others: AccPoolUse[] = []): AccSelectionError | null {
  const resolved = resolveSelection(offer, sel);
  if (!resolved) return "incomplete";
  if (resolved.nights < resolved.hotel.min_nights) return "min_nights";
  return rangeProblem(resolved.hotel, resolved.rate.pool_id, sel.checkIn, sel.checkOut, others);
}

/** What a validated discount code does for accommodation (acc_code_coverage RPC). */
export interface AccCodeCoverage {
  covers: boolean;
  max_nights: number | null;
  discount_type: string;
  discount_value: number;
}

export function parseAccCodeCoverage(data: unknown): AccCodeCoverage | null {
  const d = (Array.isArray(data) ? data[0] : data) as Record<string, any> | null | undefined;
  if (!d || typeof d !== "object" || d.covers !== true) return null;
  const max = Number(d.max_nights);
  return {
    covers: true,
    max_nights: d.max_nights != null && Number.isFinite(max) && max > 0 ? max : null,
    discount_type: String(d.discount_type ?? ""),
    discount_value: Number(d.discount_value) || 0,
  };
}

/**
 * Display-only discount on one booking: the code covers at most max_nights nights; a percentage is
 * taken from the price of those nights, a fixed amount is capped to it. The server decides the real amount.
 */
export function accommodationDiscount(resolved: AccResolved | null | undefined, coverage: AccCodeCoverage | null | undefined): number {
  if (!resolved || !coverage?.covers || resolved.nights <= 0 || resolved.total <= 0) return 0;
  const covered = Math.min(resolved.nights, coverage.max_nights ?? resolved.nights);
  const coveredPrice = Math.round((resolved.total * covered / resolved.nights) * 100) / 100;
  const raw = coverage.discount_type === "percentage"
    ? Math.round(coveredPrice * coverage.discount_value) / 100
    : Math.min(coveredPrice, coverage.discount_value);
  return Math.max(0, Math.min(coveredPrice, raw));
}

export function toPoolUse(resolved: AccResolved, sel: AccSelection): AccPoolUse {
  return { poolId: resolved.rate.pool_id, checkIn: sel.checkIn, checkOut: sel.checkOut };
}

// ── Texts ──

const BOARD_LABELS: Record<string, { hr: string; en: string }> = {
  room_only: { hr: "noćenje", en: "room only" },
  breakfast: { hr: "noćenje s doručkom", en: "bed & breakfast" },
  half_board: { hr: "polupansion", en: "half board" },
  full_board: { hr: "puni pansion", en: "full board" },
};

export function rateLabel(rate: AccRate, lang: AccLang): string {
  const room = rate.occupancy === 2
    ? (lang === "hr" ? "Dvokrevetna soba (1/2)" : "Double room (1/2)")
    : (lang === "hr" ? "Jednokrevetna soba (1/1)" : "Single room (1/1)");
  const board = BOARD_LABELS[rate.board]?.[lang] ?? rate.board;
  return `${room}, ${board}`;
}

export function formatAccDate(iso: string): string {
  if (!ISO_DATE_RE.test(iso)) return iso;
  const [y, m, d] = iso.split("-");
  return `${d}.${m}.${y}.`;
}

export function nightsLabel(n: number, lang: AccLang): string {
  if (lang === "en") return `${n} ${n === 1 ? "night" : "nights"}`;
  return `${n} ${n % 10 === 1 && n % 100 !== 11 ? "noćenje" : "noćenja"}`;
}

/** One-line description of a booking for summaries. */
export function selectionSummary(resolved: AccResolved, sel: AccSelection, lang: AccLang): string {
  return `${lang === "hr" ? "Smještaj" : "Accommodation"}: ${resolved.hotel.name}, ${rateLabel(resolved.rate, lang)}, ${formatAccDate(sel.checkIn)} – ${formatAccDate(sel.checkOut)} (${nightsLabel(resolved.nights, lang)})`;
}

/** Readable message for an ACC_* error code returned by the server. */
export function accErrorMessage(code: string | null | undefined, detail: string | null | undefined, lang: AccLang): string {
  const hr = lang === "hr";
  // Without the trailing dot: the sentence supplies its own full stop.
  const date = detail && ISO_DATE_RE.test(detail) ? formatAccDate(detail).replace(/\.$/, "") : "";
  switch (code) {
    case "ACC_SOLD_OUT":
      return hr
        ? `Odabrana soba više nije slobodna${date ? ` za noć ${date}` : ""}. Odaberite druge datume ili drugu vrstu sobe.`
        : `The selected room is no longer available${date ? ` for the night of ${date}` : ""}. Please choose other dates or another room type.`;
    case "ACC_NIGHT_NOT_OFFERED":
      return hr
        ? `Smještaj se ne nudi${date ? ` za noć ${date}` : " za odabrane datume"}. Odaberite druge datume.`
        : `Accommodation is not offered${date ? ` for the night of ${date}` : " for the selected dates"}. Please choose other dates.`;
    case "ACC_MIN_NIGHTS":
      return hr
        ? `Minimalni boravak u odabranom hotelu je ${detail || "više"} noćenja.`
        : `The minimum stay at the selected hotel is ${detail || "several"} nights.`;
    case "ACC_BAD_DATES":
      return hr ? "Datumi dolaska i odlaska nisu ispravni." : "The arrival and departure dates are not valid.";
    case "ACC_DEADLINE_PASSED":
      return hr ? "Rok za rezervaciju smještaja je istekao." : "The accommodation booking deadline has passed.";
    case "ACC_RATE_NOT_AVAILABLE":
      return hr ? "Odabrana vrsta sobe više nije dostupna. Odaberite drugu." : "The selected room type is no longer available. Please choose another.";
    case "ACC_SINGLE_ROOM":
      return hr ? "U jednokrevetnu sobu ne može se dodati druga osoba." : "A second guest cannot be added to a single room.";
    case "ACC_MISSING_ERP_CODE":
      return hr
        ? "Smještaj trenutno nije moguće rezervirati. Obratite se organizatoru."
        : "Accommodation cannot be booked at the moment. Please contact the organizer.";
    default:
      return hr
        ? "Rezervacija smještaja nije uspjela. Pokušajte ponovno ili se obratite organizatoru."
        : "The accommodation booking failed. Please try again or contact the organizer.";
  }
}
