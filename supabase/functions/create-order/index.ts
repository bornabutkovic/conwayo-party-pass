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
}

const ACC_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const ACC_UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// ── Per-event configurable attendee fields (mirrors src/lib/attendeeFields.ts) ──
type CustomFieldDef = { key: string; label: { hr: string; en: string }; type: string; required: boolean; options: string[] };
const PREDEFINED_LABELS: Record<string, { hr: string; en: string }> = {
  phone: { hr: "Telefon", en: "Phone" },
  oib: { hr: "OIB", en: "Tax ID (OIB)" },
  specialty: { hr: "Specijalnost", en: "Specialty" },
  institution: { hr: "Ustanova", en: "Institution" },
};
const CORE_FIELD_KEYS = ["first_name", "last_name", "email"];
const CUSTOM_FIELD_TYPES = ["text", "select", "phone", "email", "oib"];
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
    out.push({ key, label: { hr: hr || en, en: en || hr }, type: d.type, required: d.required === true, options });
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
      .select("id, vat_rate, currency, required_attendee_fields, attendee_field_defs")
      .eq("id", event_id)
      .single();
    if (eventError || !event) return json({ success: false, error: "Event not found" }, 404);

    const vatRate = event.vat_rate ?? 25;
    const isCompany = payer_type === "company";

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
    const accItems: Array<{ attIdx: number; rate_id: string; check_in: string; check_out: string; second_guest_name: string | null; nights: number }> = [];
    const countryCodes: Array<string | null> = [];
    for (let i = 0; i < attendeesList.length; i++) {
      const att = attendeesList[i];
      const rawCc = typeof att.country_code === "string" ? att.country_code.trim().toUpperCase() : "";
      if (rawCc && !/^[A-Z]{2}$/.test(rawCc)) {
        return json({ success: false, error: `Attendee ${i + 1} has an invalid country_code` }, 400);
      }
      countryCodes.push(rawCc || null);
      const acc = att.accommodation;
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
      accItems.push({ attIdx: i, rate_id: acc.rate_id, check_in: checkIn, check_out: checkOut, second_guest_name: second || null, nights });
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
        accAmount += Number(rate.price_per_night ?? 0) * item.nights;
      }
      accAmount = r2(accAmount);
    }

    // ── Configurable attendee fields: validate and collect custom values ──
    // Events with no configured extra fields skip every check below.
    const requiredPredefined: string[] = (Array.isArray(event.required_attendee_fields) ? event.required_attendee_fields : [])
      .filter((k: unknown): k is string => typeof k === "string" && k in PREDEFINED_LABELS);
    const customFieldDefs = parseCustomFieldDefs(event.attendee_field_defs);
    const customFieldsByAttendee: Array<Record<string, string>> = [];
    {
      const en = lang === "en";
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
        for (const def of customFieldDefs) {
          const value = cleanFieldValue(input[def.key]);
          if (!value) {
            if (def.required) return fail(i, def.label, "je obavezno", "is required");
            continue;
          }
          if (def.type === "oib" && !isValidHrOib(value)) return fail(i, def.label, "nije ispravan OIB", "is not a valid OIB");
          if (def.type === "email" && !FIELD_EMAIL_RE.test(value)) return fail(i, def.label, "nije ispravna e-mail adresa", "is not a valid email address");
          if (def.type === "select" && !def.options.includes(value)) return fail(i, def.label, "ima nedopuštenu vrijednost", "has a value that is not allowed");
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
      };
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

    if (discount && !discountApplied) {
      return json({ success: false, error: "Kod za popust ne vrijedi za odabrane ulaznice", reason: "not_applicable" }, 400);
    }

    const totalAmount = r2(lines.reduce((s, l) => s + l.netUnit * l.quantity, 0));
    // A free ticket with paid accommodation is not a free order.
    const isFree = totalAmount + accAmount <= 0;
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
          status: isFree ? "approved" : (isCompany && payment_method !== "stripe" ? "pending" : "approved"),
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
        payer_name: payer_name || (isCompany ? company_name : `${primary.first_name} ${primary.last_name}`),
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
        payment_method: isFree ? "free" : (payment_method || (isCompany ? "invoice" : "stripe")),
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

    const { error: itemsError } = await supabase.from("order_items").insert(orderItems);
    if (itemsError) {
      // Roll back: no orphan order/attendees when the DB rejects the items (e.g. TIER_DEPENDENCY)
      await supabase.from("orders").delete().eq("id", order.id);
      await supabase.from("attendees").delete().in("id", attendeeIds);
      const msg = itemsError.message || JSON.stringify(itemsError);
      console.error("[create-order] Items rejected, rolled back:", msg);
      return json({ success: false, error: msg }, 400);
    }

    // Accommodation: one atomic call reserves the rooms, inserts the accommodation items and adds
    // their sum to orders.total_amount. Every attendee already has a ticket item on this order.
    let finalTotal = totalAmount;
    if (accItems.length > 0) {
      const { data: accSum, error: accErr } = await supabase.rpc("acc_book_order", {
        p_order_id: order.id,
        p_items: accItems.map(a => ({
          attendee_id: attendeeIds[a.attIdx],
          rate_id: a.rate_id,
          check_in: a.check_in,
          check_out: a.check_out,
          second_guest_name: a.second_guest_name,
        })),
      });
      if (accErr) {
        // Same rollback as rejected items: no orphan order/attendees (order_items cascade with the order)
        await supabase.from("orders").delete().eq("id", order.id);
        await supabase.from("attendees").delete().in("id", attendeeIds);
        const msg = accErr.message || JSON.stringify(accErr);
        console.error("[create-order] Accommodation rejected, rolled back:", msg);
        const m = msg.match(/(ACC_[A-Z_]+)(?::\s*([0-9-]+))?/);
        return json({ success: false, code: m?.[1] ?? "ACC_ERROR", ...(m?.[2] ? { detail: m[2] } : {}), error: msg }, 409);
      }
      const { data: fresh } = await supabase.from("orders").select("total_amount").eq("id", order.id).single();
      finalTotal = fresh?.total_amount != null ? Number(fresh.total_amount) : r2(totalAmount + Number(accSum ?? 0));
    }

    if (discount) {
      const { error: incErr } = await supabase.rpc("increment_discount_code_usage", { p_discount_code_id: discount.id });
      if (incErr) console.error("[create-order] increment usage failed:", incErr);
    }

    if (isFree) {
      const { error: paidErr } = await supabase.from("orders").update({ status: "paid" }).eq("id", order.id);
      if (paidErr) console.error("[create-order] Failed to mark free order paid:", paidErr);
    }

    console.log("[create-order] Success. Order:", order.id, "Items:", orderItems.length);

    return json({
      success: true,
      order_id: order.id,
      order_number: order.order_number,
      primary_attendee_id: attendeeIds[0],
      attendee_ids: attendeeIds,
      total_amount: finalTotal,
      ...(accItems.length > 0 ? { accommodation_amount: r2(finalTotal - totalAmount) } : {}),
      discount_applied: !!discount,
      free: isFree,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : (typeof err === "object" ? JSON.stringify(err) : String(err));
    console.error("[create-order] Unhandled error:", message);
    return json({ success: false, error: message }, 500);
  }
});
