import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

interface AttendeeInput {
  first_name: string;
  last_name: string;
  email: string;
  phone?: string | null;
  ticket_tier_id: string;
  services?: Array<{ service_id: string; quantity: number }>;
  oib?: string | null;
  institution?: string | null;
  specialty?: string | null;
  custom_fields?: Record<string, unknown> | null;
  /** ISO-2 country of the attendee (collected with accommodation). */
  country_code?: string | null;
  accommodation?: { rate_id: string; check_in: string; check_out: string; second_guest_name?: string | null } | null;
  /** The attendee shares a room that another person already booked and paid (event opt-in). */
  roommate_name?: string | null;
}

const ACC_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const ACC_UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// ── Per-event configurable attendee fields (mirrors src/lib/attendeeFields.ts) ──
type FieldShowIf = { key: string; equals: string } | { tier_ids: string[] } | null;
type CustomFieldDef = { key: string; label: { hr: string; en: string }; type: string; required: boolean; options: string[]; showIf: FieldShowIf };
const PREDEFINED_LABELS: Record<string, { hr: string; en: string }> = {
  phone: { hr: "Telefon", en: "Phone" },
  oib: { hr: "OIB", en: "Tax ID (OIB)" },
  specialty: { hr: "Specijalnost", en: "Specialty" },
  institution: { hr: "Ustanova", en: "Institution" },
};
const CORE_FIELD_KEYS = ["first_name", "last_name", "email"];
const CUSTOM_FIELD_TYPES = ["text", "select", "phone", "email", "oib", "file"];

function parseShowIf(raw: unknown): FieldShowIf {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const s = raw as Record<string, unknown>;
  if (Array.isArray(s.tier_ids)) {
    const ids = s.tier_ids.filter((t): t is string => typeof t === "string" && !!t.trim()).map(t => t.trim());
    return ids.length > 0 ? { tier_ids: ids } : null;
  }
  const key = typeof s.key === "string" ? s.key.trim() : "";
  if (!key || !["string", "number", "boolean"].includes(typeof s.equals)) return null;
  return { key, equals: String(s.equals).trim() };
}
const FIELD_EMAIL_RE = /^[^@\s,;]+@[^@\s,;]+\.[^@\s,;]+$/;

function isValidHrOib(oib: string): boolean {
  if (!/^\d{11}$/.test(oib)) return false;
  let a = 10;
  for (let i = 0; i < 10; i++) {
    a = (a + Number(oib[i])) % 10;
    if (a === 0) a = 10;
    a = (a * 2) % 11;
  }
  return (11 - a) % 10 === Number(oib[10]);
}

function parseCustomFieldDefs(defs: unknown): CustomFieldDef[] {
  if (!Array.isArray(defs)) return [];
  const out: CustomFieldDef[] = [];
  for (const raw of defs) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) continue;
    const d = raw as Record<string, unknown>;
    const key = typeof d.key === "string" ? d.key.trim() : "";
    if (!key || key.length > 100) continue;
    if (CORE_FIELD_KEYS.includes(key) || key in PREDEFINED_LABELS || out.some(f => f.key === key)) continue;
    if (typeof d.type !== "string" || !CUSTOM_FIELD_TYPES.includes(d.type)) continue;
    let hr = "", en = "";
    if (typeof d.label === "string") hr = en = d.label.trim();
    else if (d.label && typeof d.label === "object") {
      const l = d.label as Record<string, unknown>;
      hr = typeof l.hr === "string" ? l.hr.trim() : "";
      en = typeof l.en === "string" ? l.en.trim() : "";
    }
    if (!hr && !en) continue;
    const options = d.type === "select" && Array.isArray(d.options)
      ? [...new Set(d.options.filter((o): o is string => typeof o === "string").map(o => o.trim()).filter(Boolean))]
      : [];
    if (d.type === "select" && options.length === 0) continue;
    out.push({ key, label: { hr: hr || en, en: en || hr }, type: d.type, required: d.required === true, options, showIf: parseShowIf(d.show_if) });
  }
  return out;
}

const cleanFieldValue = (v: unknown): string =>
  (typeof v === "string" || typeof v === "number" || typeof v === "boolean") ? String(v).trim().slice(0, 500) : "";

const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

const r2 = (n: number) => Math.round(n * 100) / 100;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    const xff = req.headers.get("x-forwarded-for");
    const callerIp =
      (xff ? xff.split(",")[0].trim() : null) ||
      req.headers.get("cf-connecting-ip") ||
      req.headers.get("x-real-ip") ||
      null;

    const body = await req.json();
    console.log("[create-order] Full request body:", JSON.stringify(body));

    const {
      event_id,
      attendees: attendeesInput,
      profile_id,
      payer_type,
      payer_name,
      payer_address,
      payer_city,
      payer_postal_code,
      payer_country_code,
      payer_country_name,
      company_name,
      company_oib,
      billing_email,
      po_number,
      payment_method,
      lang,
      terms_accepted,
      terms_accepted_at,
      gdpr_consent_given,
      gdpr_consent_at,
    } = body;
    const discountCodeInput: string | null =
      (body.discount_code ?? body.discountCode ?? body.promo_code ?? null) || null;

    const attendeesList: AttendeeInput[] = attendeesInput || [];

    if (!event_id) return json({ success: false, error: "Missing event_id" }, 400);
    if (attendeesList.length === 0) return json({ success: false, error: "At least one attendee is required" }, 400);

    for (let i = 0; i < attendeesList.length; i++) {
      const a = attendeesList[i];
      if (!a.first_name?.trim() || !a.last_name?.trim() || !a.email?.trim()) {
        return json({ success: false, error: `Attendee ${i + 1} is missing first_name, last_name, or email` }, 400);
      }
      if (!a.ticket_tier_id) {
        return json({ success: false, error: `Attendee ${i + 1} is missing ticket_tier_id` }, 400);
      }
    }

    const { data: event, error: eventError } = await supabase
      .from("events")
      .select("id, vat_rate, currency, required_attendee_fields, attendee_field_defs, registration_options")
      .eq("id", event_id)
      .single();
    if (eventError || !event) return json({ success: false, error: "Event not found" }, 404);

    const vatRate = event.vat_rate ?? 25;
    const isCompany = payer_type === "company";
    const en = lang === "en";

    // ── Opt-in registration options (events.registration_options); everything is off by default ──
    const regOpts: Record<string, any> =
      event.registration_options && typeof event.registration_options === "object" && !Array.isArray(event.registration_options)
        ? event.registration_options
        : {};
    const optionOff = (hr: string, enMsg: string) =>
      json({ success: false, code: "OPTION_NOT_ENABLED", error: en ? enMsg : hr }, 400);

    // Sponsor / organizer payer: never free automatically, always invoice, waits for the organizer's confirmation.
    const isSponsor = payer_type === "sponsor";
    let sponsorName = "";
    if (isSponsor) {
      if (body.payer_is_organizer === true) {
        const org = regOpts.organizer_payer;
        // The organizer name comes from the event, never from the client.
        const orgName = org && typeof org === "object" && org.enabled === true && typeof org.name === "string" ? org.name.trim() : "";
        if (!orgName) return optionOff("Organizator ne pokriva kotizaciju za ovaj događaj.", "The organizer does not cover the fee for this event.");
        sponsorName = orgName.slice(0, 200);
      } else {
        if (regOpts.sponsor_payer !== true) return optionOff("Plaćanje putem sponzora nije omogućeno za ovaj događaj.", "Sponsor payment is not enabled for this event.");
        sponsorName = (typeof payer_name === "string" ? payer_name.trim() : "").slice(0, 200);
        if (!sponsorName) return json({ success: false, code: "SPONSOR_NAME_REQUIRED", error: en ? "Sponsor name is required" : "Naziv sponzora je obavezan" }, 400);
      }
    }

    const allTierIds = [...new Set(attendeesList.map(a => a.ticket_tier_id))];
    const allServiceIds = [...new Set(attendeesList.flatMap(a => (a.services || []).map(s => s.service_id)))];

    const { data: tierData } = await supabase
      .from("ticket_tiers")
      .select("id, name, price, erp_code, sales_start, sales_end")
      .in("id", allTierIds);
    const tierMap = new Map((tierData ?? []).map(t => [t.id, t]));

    const now = new Date();
    for (const tierId of allTierIds) {
      const tier = tierMap.get(tierId);
      if (!tier) return json({ success: false, error: "Invalid ticket tier" }, 400);
      const start = tier.sales_start ? new Date(tier.sales_start) : null;
      const end = tier.sales_end ? new Date(tier.sales_end) : null;
      if ((start && now < start) || (end && now > end)) {
        return json({ success: false, error: `Ticket tier "${tier.name}" is no longer available for purchase` }, 400);
      }
    }

    // ── Accommodation (optional) and attendee country ──
    // Prices are never taken from the client. The amount computed here only decides whether the
    // order is free; acc_book_order inserts the items and adds the sum to orders.total_amount.
    const accFail = (code: string, detail?: string) =>
      json({ success: false, code, ...(detail ? { detail } : {}), error: detail ? `${code}:${detail}` : code }, 409);
    const accItems: Array<{ attIdx: number; rate_id: string; check_in: string; check_out: string; second_guest_name: string | null; nights: number; total: number }> = [];
    const countryCodes: Array<string | null> = [];
    const roommateClaims: Array<{ attIdx: number; name: string }> = [];
    for (let i = 0; i < attendeesList.length; i++) {
      const att = attendeesList[i];
      const rawCc = typeof att.country_code === "string" ? att.country_code.trim().toUpperCase() : "";
      if (rawCc && !/^[A-Z]{2}$/.test(rawCc)) {
        return json({ success: false, error: `Attendee ${i + 1} has an invalid country_code` }, 400);
      }
      countryCodes.push(rawCc || null);
      const acc = att.accommodation;
      if (att.roommate_name !== undefined && att.roommate_name !== null) {
        if (regOpts.roommate_note !== true) return optionOff("Dijeljenje sobe nije omogućeno za ovaj događaj.", "Room sharing is not enabled for this event.");
        if (acc !== undefined && acc !== null) {
          return json({ success: false, code: "ROOMMATE_WITH_ROOM", error: en ? `Attendee ${i + 1} cannot both book a room and share someone else's room` : `Sudionik ${i + 1} ne može istodobno rezervirati sobu i dijeliti tuđu sobu` }, 400);
        }
        const rn = typeof att.roommate_name === "string" ? att.roommate_name.trim().slice(0, 200) : "";
        if (!rn) return json({ success: false, code: "ROOMMATE_NAME_REQUIRED", error: en ? `Attendee ${i + 1}: roommate first and last name is required` : `Sudionik ${i + 1}: ime i prezime osobe s kojom dijeli sobu je obavezno` }, 400);
        roommateClaims.push({ attIdx: i, name: rn });
      }
      if (acc === undefined || acc === null) continue;
      if (typeof acc !== "object" || typeof acc.rate_id !== "string" || !ACC_UUID_RE.test(acc.rate_id)) {
        return accFail("ACC_RATE_NOT_AVAILABLE");
      }
      const checkIn = String(acc.check_in ?? "");
      const checkOut = String(acc.check_out ?? "");
      const nights = ACC_DATE_RE.test(checkIn) && ACC_DATE_RE.test(checkOut)
        ? (Date.parse(`${checkOut}T00:00:00Z`) - Date.parse(`${checkIn}T00:00:00Z`)) / 86_400_000
        : NaN;
      if (!Number.isInteger(nights) || nights <= 0) return accFail("ACC_BAD_DATES");
      const second = typeof acc.second_guest_name === "string" ? acc.second_guest_name.trim().slice(0, 200) : "";
      accItems.push({ attIdx: i, rate_id: acc.rate_id, check_in: checkIn, check_out: checkOut, second_guest_name: second || null, nights, total: 0 });
    }
    let accAmount = 0;
    if (accItems.length > 0) {
      const rateIds = [...new Set(accItems.map(a => a.rate_id))];
      const { data: rateRows, error: rateErr } = await supabase
        .from("acc_rates")
        .select("id, hotel_id, price_per_night, active")
        .in("id", rateIds);
      if (rateErr) throw rateErr;
      const hotelIds = [...new Set((rateRows ?? []).map(r => r.hotel_id))];
      const { data: hotelRows, error: hotelErr } = hotelIds.length > 0
        ? await supabase.from("acc_hotels").select("id, event_id, active").in("id", hotelIds)
        : { data: [], error: null };
      if (hotelErr) throw hotelErr;
      const hotelMap = new Map((hotelRows ?? []).map(h => [h.id, h]));
      const rateMap = new Map((rateRows ?? []).map(r => [r.id, r]));
      for (const item of accItems) {
        const rate = rateMap.get(item.rate_id);
        const hotel = rate ? hotelMap.get(rate.hotel_id) : null;
        if (!rate || !rate.active || !hotel || !hotel.active || hotel.event_id !== event_id) {
          return accFail("ACC_RATE_NOT_AVAILABLE");
        }
        item.total = r2(Number(rate.price_per_night ?? 0) * item.nights);
        accAmount += Number(rate.price_per_night ?? 0) * item.nights;
      }
      accAmount = r2(accAmount);
    }

    // ── Separate accommodation payer (opt-in): the rooms go on a second order for that payer ──
    type AccPayer = {
      type: "company" | "sponsor"; name: string; oib: string | null; address: string | null; city: string | null;
      postal_code: string | null; country_code: string; country_name: string; billing_email: string | null;
    };
    let accPayer: AccPayer | null = null;
    if (body.accommodation_payer !== undefined && body.accommodation_payer !== null) {
      const ap = body.accommodation_payer;
      if (regOpts.accommodation_payer !== true) return optionOff("Zaseban platitelj smještaja nije omogućen za ovaj događaj.", "A separate accommodation payer is not enabled for this event.");
      const badPayer = (hr: string, enMsg: string) => json({ success: false, code: "ACC_PAYER_INVALID", error: en ? enMsg : hr }, 400);
      if (accItems.length === 0) return badPayer("Platitelj smještaja može se navesti samo uz odabranu sobu.", "An accommodation payer can only be given together with a selected room.");
      const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
      if (typeof ap !== "object" || Array.isArray(ap) || (ap.type !== "company" && ap.type !== "sponsor")) {
        return badPayer("Platitelj smještaja mora biti tvrtka ili sponzor.", "The accommodation payer must be a company or a sponsor.");
      }
      const apName = str(ap.name, 200);
      if (!apName) return badPayer("Naziv platitelja smještaja je obavezan.", "The accommodation payer's name is required.");
      const apEmail = ap.type === "company" ? str(ap.billing_email, 255) : "";
      if (apEmail && !FIELD_EMAIL_RE.test(apEmail)) return badPayer("E-mail platitelja smještaja nije ispravan.", "The accommodation payer's e-mail is not valid.");
      const apCc = ap.type === "company" ? str(ap.country_code, 10).toUpperCase() : "";
      accPayer = {
        type: ap.type,
        name: apName,
        oib: ap.type === "company" ? (str(ap.oib, 20) || null) : null,
        address: ap.type === "company" ? (str(ap.address, 200) || null) : null,
        city: ap.type === "company" ? (str(ap.city, 100) || null) : null,
        postal_code: ap.type === "company" ? (str(ap.postal_code, 20) || null) : null,
        country_code: apCc || "HR",
        country_name: (ap.type === "company" ? str(ap.country_name, 100) : "") || (apCc && apCc !== "HR" ? apCc : "Croatia"),
        billing_email: apEmail || null,
      };
    }

    // ── Configurable attendee fields: validate and collect custom values ──
    // Events with no configured extra fields skip every check below.
    const requiredPredefined: string[] = (Array.isArray(event.required_attendee_fields) ? event.required_attendee_fields : [])
      .filter((k: unknown): k is string => typeof k === "string" && k in PREDEFINED_LABELS);
    const customFieldDefs = parseCustomFieldDefs(event.attendee_field_defs);
    const customFieldsByAttendee: Array<Record<string, string>> = [];
    const fileValueRe = new RegExp(`^${String(event.id).replace(/[^0-9a-f-]/gi, "")}/[0-9a-f-]{36}\\.(pdf|jpg|jpeg|png)$`);
    {
      const fail = (i: number, label: { hr: string; en: string }, hr: string, enMsg: string) =>
        json({
          success: false,
          code: "ATTENDEE_FIELD",
          error: en ? `Attendee ${i + 1}: field "${label.en}" ${enMsg}` : `Sudionik ${i + 1}: polje "${label.hr}" ${hr}`,
        }, 400);
      for (let i = 0; i < attendeesList.length; i++) {
        const att = attendeesList[i];
        const tierIsFree = Number(tierMap.get(att.ticket_tier_id)?.price ?? 0) <= 0;
        for (const key of requiredPredefined) {
          // Company payers: institution is taken from company_name
          if (key === "institution" && isCompany) continue;
          const value = cleanFieldValue((att as unknown as Record<string, unknown>)[key]);
          if (!value) {
            // OIB stays optional on free tickets (the free registration form presents it as optional)
            if (key === "oib" && tierIsFree) continue;
            return fail(i, PREDEFINED_LABELS[key], "je obavezno", "is required");
          }
          if (key === "oib" && !isValidHrOib(value)) {
            return fail(i, PREDEFINED_LABELS[key], "nije ispravan OIB", "is not a valid OIB");
          }
        }
        const stored: Record<string, string> = {};
        const input = (att.custom_fields && typeof att.custom_fields === "object" && !Array.isArray(att.custom_fields))
          ? att.custom_fields as Record<string, unknown>
          : {};
        // A field with show_if exists only while its condition holds: otherwise it is neither validated nor stored.
        const shownMemo = new Map<string, boolean>();
        const isShown = (def: CustomFieldDef, trail: string[]): boolean => {
          if (!def.showIf) return true;
          if (shownMemo.has(def.key)) return shownMemo.get(def.key)!;
          let ok: boolean;
          if ("tier_ids" in def.showIf) {
            ok = def.showIf.tier_ids.includes(att.ticket_tier_id);
          } else {
            const otherKey = def.showIf.key;
            const other = customFieldDefs.find(d => d.key === otherKey);
            ok = !!other && !trail.includes(other.key) && isShown(other, [...trail, def.key])
              && cleanFieldValue(input[other.key]) === def.showIf.equals;
          }
          shownMemo.set(def.key, ok);
          return ok;
        };
        for (const def of customFieldDefs) {
          if (!isShown(def, [])) continue;
          const value = cleanFieldValue(input[def.key]);
          if (!value) {
            if (def.required) return fail(i, def.label, "je obavezno", "is required");
            continue;
          }
          if (def.type === "oib" && !isValidHrOib(value)) return fail(i, def.label, "nije ispravan OIB", "is not a valid OIB");
          if (def.type === "email" && !FIELD_EMAIL_RE.test(value)) return fail(i, def.label, "nije ispravna e-mail adresa", "is not a valid email address");
          if (def.type === "select" && !def.options.includes(value)) return fail(i, def.label, "ima nedopuštenu vrijednost", "has a value that is not allowed");
          if (def.type === "file" && !fileValueRe.test(value)) return fail(i, def.label, "nije ispravno učitan dokument", "is not a correctly uploaded document");
          stored[def.key] = value;
        }
        customFieldsByAttendee.push(stored);
      }
    }

    let serviceMap = new Map<string, { id: string; name: string; price: number; erp_code: string | null }>();
    if (allServiceIds.length > 0) {
      const { data: svcData } = await supabase
        .from("event_services")
        .select("id, name, price, erp_code")
        .in("id", allServiceIds);
      serviceMap = new Map((svcData ?? []).map(s => [s.id, s]));
    }

    let discount: {
      id: string; type: string; value: number;
      allTickets: boolean; allServices: boolean;
      tierIds: string[]; serviceIds: string[];
      coversAcc: boolean; accMaxNights: number | null;
    } | null = null;

    if (discountCodeInput && String(discountCodeInput).trim()) {
      const { data: vRows, error: vErr } = await supabase.rpc("validate_discount_code", {
        p_event_id: event_id,
        p_code: String(discountCodeInput),
      });
      const v = Array.isArray(vRows) ? vRows[0] : vRows;
      if (vErr || !v || !v.valid) {
        console.error("[create-order] Invalid discount code:", discountCodeInput, vErr, v?.reason);
        return json({ success: false, error: "Kod za popust nije valjan", reason: v?.reason ?? "invalid" }, 400);
      }
      discount = {
        id: v.discount_code_id,
        type: v.discount_type,
        value: Number(v.discount_value),
        allTickets: !!v.applies_to_all_tickets,
        allServices: !!v.applies_to_all_services,
        tierIds: v.target_ticket_tier_ids ?? [],
        serviceIds: v.target_event_service_ids ?? [],
        coversAcc: false,
        accMaxNights: null,
      };
      // Does the code also cover accommodation? (acc_apply_discount applies it after the rooms are booked)
      const { data: codeRow, error: codeErr } = await supabase
        .from("discount_codes")
        .select("applies_to_accommodation, accommodation_max_nights")
        .eq("id", discount.id)
        .maybeSingle();
      if (codeErr) throw codeErr;
      discount.coversAcc = codeRow?.applies_to_accommodation === true;
      discount.accMaxNights = codeRow?.accommodation_max_nights != null ? Number(codeRow.accommodation_max_nights) : null;
    }

    const unitDiscount = (price: number): number => {
      if (!discount || price <= 0) return 0;
      if (discount.type === "percentage") return r2(Math.min(price, (price * discount.value) / 100));
      return r2(Math.min(price, discount.value));
    };
    const tierEligible = (tierId: string) => !!discount && (discount.allTickets || discount.tierIds.includes(tierId));
    const serviceEligible = (svcId: string) => !!discount && (discount.allServices || discount.serviceIds.includes(svcId));

    type Line = {
      attIdx: number; kind: "ticket" | "service"; refId: string; description: string;
      quantity: number; listUnit: number; netUnit: number; discountAmount: number; erp_code: string | null;
    };
    const lines: Line[] = [];
    let discountApplied = false;

    attendeesList.forEach((att, idx) => {
      const tier = tierMap.get(att.ticket_tier_id)!;
      const listUnit = Number(tier.price ?? 0);
      const d = tierEligible(att.ticket_tier_id) ? unitDiscount(listUnit) : 0;
      if (d > 0) discountApplied = true;
      lines.push({
        attIdx: idx, kind: "ticket", refId: att.ticket_tier_id, description: tier.name ?? "Ticket",
        quantity: 1, listUnit, netUnit: r2(listUnit - d), discountAmount: d, erp_code: tier.erp_code || null,
      });
      for (const svc of (att.services || [])) {
        const service = serviceMap.get(svc.service_id);
        const sList = Number(service?.price ?? 0);
        const qty = svc.quantity || 1;
        const sd = serviceEligible(svc.service_id) ? unitDiscount(sList) : 0;
        if (sd > 0) discountApplied = true;
        lines.push({
          attIdx: idx, kind: "service", refId: svc.service_id, description: service?.name ?? "Service",
          quantity: qty, listUnit: sList, netUnit: r2(sList - sd), discountAmount: r2(sd * qty),
          erp_code: service?.erp_code || null,
        });
      }
    });

    // A code that covers accommodation counts as applied when a room is selected, even with no matching ticket/service.
    const accDiscountApplies = !!discount && discount.coversAcc && accItems.length > 0;
    if (discount && !discountApplied && !accDiscountApplies) {
      return json({ success: false, error: "Kod za popust ne vrijedi za odabrane ulaznice", reason: "not_applicable" }, 400);
    }

    const totalAmount = r2(lines.reduce((s, l) => s + l.netUnit * l.quantity, 0));
    // Expected accommodation discount (same rule as acc_apply_discount); the final totals are re-read from the DB below.
    let accDiscountEst = 0;
    if (accDiscountApplies) {
      for (const item of accItems) {
        if (item.total <= 0) continue;
        const covered = r2(item.total * Math.min(item.nights, discount!.accMaxNights ?? item.nights) / item.nights);
        accDiscountEst += discount!.type === "percentage" ? r2(covered * discount!.value / 100) : Math.min(covered, discount!.value);
      }
    }
    // Accommodation billed to a separate payer is not part of this order.
    const accOnMainEst = accPayer ? 0 : Math.max(0, r2(accAmount - accDiscountEst));
    // A free ticket with paid accommodation is not a free order. Sponsor/organizer payers are never free automatically.
    const isFree = !isSponsor && totalAmount + accOnMainEst <= 0;
    const attendeeStatus = (free: boolean) =>
      free ? "approved" : ((isCompany && payment_method !== "stripe") || isSponsor ? "pending" : "approved");
    const orderPaymentMethod = (free: boolean) =>
      free ? "free" : isSponsor ? "invoice" : (payment_method || (isCompany ? "invoice" : "stripe"));
    console.log("[create-order] Total:", totalAmount, "Accommodation:", accAmount, "Discount:", discount?.id ?? "none", "Free:", isFree);

    const primary = attendeesList[0];
    const primaryPhone = primary.phone || null;
    const attendeeIds: string[] = [];
    for (let i = 0; i < attendeesList.length; i++) {
      const att = attendeesList[i];
      const ticketLine = lines.find(l => l.attIdx === i && l.kind === "ticket")!;
      const { data: createdAtt, error: attError } = await supabase
        .from("attendees")
        .insert({
          event_id,
          ticket_tier_id: att.ticket_tier_id,
          first_name: att.first_name,
          last_name: att.last_name,
          email: att.email,
          phone: att.phone || primaryPhone,
          profile_id: attendeeIds.length === 0 ? (profile_id || null) : null,
          oib: att.oib || null,
          institution: isCompany ? (company_name || null) : (att.institution || null),
          specialty: att.specialty || null,
          ...(customFieldDefs.length > 0 ? { custom_fields: customFieldsByAttendee[i] ?? {} } : {}),
          ...(countryCodes[i] ? { country_code: countryCodes[i] } : {}),
          status: attendeeStatus(isFree),
          payment_status: "pending",
          price_paid: ticketLine.netUnit,
        })
        .select("id")
        .single();
      if (attError) throw attError;
      attendeeIds.push(createdAtt.id);
    }

    const { data: order, error: orderError } = await supabase
      .from("orders")
      .insert({
        event_id,
        attendee_id: attendeeIds[0],
        payer_name: isSponsor ? sponsorName : (payer_name || (isCompany ? company_name : `${primary.first_name} ${primary.last_name}`)),
        payer_type: payer_type || "individual",
        payer_oib: company_oib || null,
        payer_address: payer_address || null,
        payer_city: payer_city || null,
        payer_postal_code: payer_postal_code || null,
        payer_country_code: payer_country_code || "HR",
        payer_country_name: payer_country_name || "Croatia",
        billing_email: billing_email || primary.email,
        contact_name: `${primary.first_name} ${primary.last_name}`,
        contact_email: primary.email,
        contact_phone: primaryPhone,
        po_number: po_number || null,
        payment_method: orderPaymentMethod(isFree),
        lang: lang === "en" ? "en" : "hr",
        status: "draft",
        total_amount: totalAmount,
        is_group_order: attendeesList.length > 1,
        terms_accepted: terms_accepted ?? false,
        terms_accepted_at: terms_accepted_at || null,
        gdpr_consent_given: gdpr_consent_given ?? false,
        gdpr_consent_at: gdpr_consent_at || null,
        terms_ip: callerIp,
      })
      .select("id, order_number")
      .single();
    if (orderError) throw orderError;

    const orderItems = lines.map(l => {
      const lineTotal = r2(l.netUnit * l.quantity);
      const vat = Number(((lineTotal * vatRate) / (100 + vatRate)).toFixed(2));
      const eligible = l.discountAmount > 0;
      return {
        order_id: order.id,
        attendee_id: attendeeIds[l.attIdx],
        ticket_type_id: l.kind === "ticket" ? l.refId : null,
        service_id: l.kind === "service" ? l.refId : null,
        description: l.description,
        quantity: l.quantity,
        unit_price: l.netUnit,
        total_price: lineTotal,
        vat_amount: vat,
        price_at_purchase: l.listUnit,
        erp_code: l.erp_code,
        item_type: l.kind,
        discount_code_id: eligible ? discount!.id : null,
        discount_amount: eligible ? l.discountAmount : 0,
      };
    });

    // Rollback: no orphan orders/attendees. Rooms already booked are released first (bookings block the order delete).
    const createdOrderIds: string[] = [order.id];
    let roomsBooked = false;
    const rollback = async (why: string) => {
      console.error("[create-order] Rolling back:", why);
      if (roomsBooked) {
        const { error: relErr } = await supabase.from("acc_bookings").update({ status: "cancelled" }).in("order_id", createdOrderIds);
        if (relErr) console.error("[create-order] rollback: releasing rooms failed:", relErr.message);
        const { error: bkErr } = await supabase.from("acc_bookings").delete().in("order_id", createdOrderIds);
        if (bkErr) console.error("[create-order] rollback: deleting bookings failed:", bkErr.message);
      }
      const { error: ordErr } = await supabase.from("orders").delete().in("id", createdOrderIds);
      if (ordErr) {
        console.error("[create-order] rollback: deleting orders failed:", ordErr.message);
        // Last resort: nothing may stay payable.
        await supabase.from("orders").update({ status: "cancelled" }).in("id", createdOrderIds);
        await supabase.from("attendees").update({ status: "cancelled" }).in("id", attendeeIds);
        return;
      }
      const { error: attErr } = await supabase.from("attendees").delete().in("id", attendeeIds);
      if (attErr) console.error("[create-order] rollback: deleting attendees failed:", attErr.message);
    };

    const { error: itemsError } = await supabase.from("order_items").insert(orderItems);
    if (itemsError) {
      // Roll back: no orphan order/attendees when the DB rejects the items (e.g. TIER_DEPENDENCY)
      const msg = itemsError.message || JSON.stringify(itemsError);
      await rollback(`items rejected: ${msg}`);
      return json({ success: false, error: msg }, 400);
    }

    // Separate accommodation payer: a second draft order (invoice) that will hold only the rooms.
    let accOrder: { id: string; order_number: number | string } | null = null;
    if (accPayer) {
      const { data: secondOrder, error: secondErr } = await supabase
        .from("orders")
        .insert({
          event_id,
          attendee_id: attendeeIds[0],
          payer_name: accPayer.name,
          payer_type: accPayer.type,
          payer_oib: accPayer.oib,
          payer_address: accPayer.address,
          payer_city: accPayer.city,
          payer_postal_code: accPayer.postal_code,
          payer_country_code: accPayer.country_code,
          payer_country_name: accPayer.country_name,
          billing_email: accPayer.billing_email || primary.email,
          contact_name: `${primary.first_name} ${primary.last_name}`,
          contact_email: primary.email,
          contact_phone: primaryPhone,
          payment_method: "invoice",
          lang: lang === "en" ? "en" : "hr",
          status: "draft",
          total_amount: 0,
          is_group_order: attendeesList.length > 1,
          terms_accepted: terms_accepted ?? false,
          terms_accepted_at: terms_accepted_at || null,
          gdpr_consent_given: gdpr_consent_given ?? false,
          gdpr_consent_at: gdpr_consent_at || null,
          terms_ip: callerIp,
        })
        .select("id, order_number")
        .single();
      if (secondErr || !secondOrder) {
        const msg = secondErr?.message || "Accommodation order was not created";
        await rollback(`accommodation order failed: ${msg}`);
        return json({ success: false, error: msg }, 500);
      }
      accOrder = secondOrder;
      createdOrderIds.push(secondOrder.id);
    }

    // Attendees who share a room that someone else booked: recorded for the organizer, no price effect.
    if (roommateClaims.length > 0) {
      const { error: claimErr } = await supabase.from("acc_roommate_claims").insert(
        roommateClaims.map(c => ({ event_id, attendee_id: attendeeIds[c.attIdx], stated_name: c.name })),
      );
      if (claimErr) {
        await rollback(`roommate claims failed: ${claimErr.message}`);
        return json({ success: false, error: claimErr.message }, 500);
      }
    }

    // Accommodation: one atomic call reserves the rooms, inserts the accommodation items and adds
    // their sum to orders.total_amount. Every attendee already has a ticket item on the main order.
    const accOrderId = accOrder?.id ?? order.id;
    let mainTotal = totalAmount;
    let accOrderTotal = 0;
    if (accItems.length > 0) {
      const { data: accSum, error: accErr } = await supabase.rpc("acc_book_order", {
        p_order_id: accOrderId,
        p_items: accItems.map(a => ({
          attendee_id: attendeeIds[a.attIdx],
          rate_id: a.rate_id,
          check_in: a.check_in,
          check_out: a.check_out,
          second_guest_name: a.second_guest_name,
        })),
      });
      if (accErr) {
        // Same rollback as rejected items: no orphan orders/attendees (order_items cascade with the order)
        const msg = accErr.message || JSON.stringify(accErr);
        await rollback(`accommodation rejected: ${msg}`);
        const m = msg.match(/(ACC_[A-Z_]+)(?::\s*([0-9-]+))?/);
        return json({ success: false, code: m?.[1] ?? "ACC_ERROR", ...(m?.[2] ? { detail: m[2] } : {}), error: msg }, 409);
      }
      roomsBooked = true;

      // Discount code that covers accommodation: the DB discounts the room lines and the order total.
      let accDiscSum = 0;
      if (accDiscountApplies) {
        const { data: discSum, error: accDiscErr } = await supabase.rpc("acc_apply_discount", { p_order_id: accOrderId, p_code_id: discount!.id });
        accDiscSum = Number(discSum ?? 0);
        if (accDiscErr) {
          await rollback(`accommodation discount failed: ${accDiscErr.message}`);
          return json({ success: false, code: "ACC_DISCOUNT_FAILED", error: accDiscErr.message }, 409);
        }
      }

      // Final totals come from the database, never from the amounts computed above.
      const { data: freshRows, error: freshErr } = await supabase.from("orders").select("id, total_amount").in("id", createdOrderIds);
      const freshMain = (freshRows ?? []).find(r => r.id === order.id);
      const freshAcc = accOrder ? (freshRows ?? []).find(r => r.id === accOrder!.id) : null;
      if (freshErr) console.error("[create-order] Re-reading totals failed, using the sums returned by the booking calls:", freshErr.message);
      // Fallback: the sums the two database calls returned (still database values, not client or estimated ones).
      const bookedNet = r2(Number(accSum ?? 0) - accDiscSum);
      mainTotal = freshMain?.total_amount != null ? Number(freshMain.total_amount) : (accOrder ? totalAmount : r2(totalAmount + bookedNet));
      accOrderTotal = accOrder ? (freshAcc?.total_amount != null ? Number(freshAcc.total_amount) : bookedNet) : 0;
    }

    if (discount) {
      const { error: incErr } = await supabase.rpc("increment_discount_code_usage", { p_discount_code_id: discount.id });
      if (incErr) console.error("[create-order] increment usage failed:", incErr);
    }

    // Free status from the final totals. Only individual/company payers can be free; a total above 0 never is.
    const mainFree = !isSponsor && mainTotal <= 0;
    if (mainFree !== isFree) {
      // The estimate made before booking differed from the DB total: align the method and attendee status.
      const { error: fixOrdErr } = await supabase.from("orders").update({ payment_method: orderPaymentMethod(mainFree) }).eq("id", order.id);
      if (fixOrdErr) console.error("[create-order] Failed to align payment method:", fixOrdErr.message);
      const { error: fixAttErr } = await supabase.from("attendees").update({ status: attendeeStatus(mainFree) }).in("id", attendeeIds);
      if (fixAttErr) console.error("[create-order] Failed to align attendee status:", fixAttErr.message);
    }
    if (mainFree) {
      const { error: paidErr } = await supabase.from("orders").update({ status: "paid" }).eq("id", order.id);
      if (paidErr) console.error("[create-order] Failed to mark free order paid:", paidErr);
    }
    const accOrderFree = !!accOrder && accPayer!.type === "company" && accOrderTotal <= 0;
    if (accOrderFree) {
      const { error: accPaidErr } = await supabase.from("orders").update({ status: "paid" }).eq("id", accOrder!.id);
      if (accPaidErr) console.error("[create-order] Failed to mark free accommodation order paid:", accPaidErr);
    }

    console.log("[create-order] Success. Order:", order.id, "Items:", orderItems.length, "Total:", mainTotal, accOrder ? `Accommodation order: ${accOrder.id} (${accOrderTotal})` : "");

    return json({
      success: true,
      order_id: order.id,
      order_number: order.order_number,
      primary_attendee_id: attendeeIds[0],
      attendee_ids: attendeeIds,
      total_amount: mainTotal,
      ...(accItems.length > 0 ? { accommodation_amount: accOrder ? accOrderTotal : r2(mainTotal - totalAmount) } : {}),
      ...(accOrder ? { accommodation_order_id: accOrder.id, accommodation_order_number: accOrder.order_number, accommodation_free: accOrderFree } : {}),
      ...(isSponsor ? { requires_confirmation: true } : {}),
      discount_applied: !!discount,
      free: mainFree,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : (typeof err === "object" ? JSON.stringify(err) : String(err));
    console.error("[create-order] Unhandled error:", message);
    return json({ success: false, error: message }, 500);
  }
});
