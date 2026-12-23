import { useEffect, useState, useRef, useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { useEvent, useTicketTiers } from "@/hooks/useEvent";
import { useEventServices } from "@/hooks/useEventServices";
import { useLanguage, tr } from "@/hooks/useLanguage";
import { supabase } from "@/integrations/supabase/client";
import { ConvwayoHeader } from "@/components/ConvwayoHeader";
import { EventBrandingProvider } from "@/components/event/EventBrandingProvider";
import { EventPageSkeleton } from "@/components/event/EventPageSkeleton";
import { EventNotFound } from "@/components/event/EventNotFound";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/hooks/use-toast";
import { Loader2, Building2, UserIcon, CreditCard, Plus, Minus, CheckCircle2, LogIn, CalendarDays, MapPin, Lock, HandCoins, Landmark } from "lucide-react";
import { Link } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import { OrderConfirmation } from "@/components/event/OrderConfirmation";
import { SimpleFreeRegistrationForm } from "@/components/event/SimpleFreeRegistrationForm";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { format } from "date-fns";
import { hr as hrLocale } from "date-fns/locale";
import { COUNTRIES, getCountryZone } from '@/lib/countries';
import { isValidHrOib, getExtraAttendeeFields, validateAttendeeFieldValue, buildAttendeePayload, visibleAttendeeFields, type FieldError } from "@/lib/attendeeFields";
import { parseRegistrationOptions } from "@/lib/registrationOptions";
import { AccommodationPayerFields, accommodationPayerError, EMPTY_ACCOMMODATION_PAYER, type AccommodationPayer } from "@/components/event/AccommodationPayerFields";
import { AttendeeExtraFieldInput } from "@/components/event/AttendeeExtraFieldInput";
import { AccommodationPicker } from "@/components/event/AccommodationPicker";
import { useAccommodationOffer } from "@/hooks/useAccommodationOffer";
import { accErrorMessage, accommodationDiscount, formatAccDate, nightsLabel, parseAccCodeCoverage, rateLabel, resolveSelection, selectionError, selectionSummary, toPoolUse, type AccCodeCoverage, type AccPoolUse, type AccSelection } from "@/lib/accommodation";

/** Who pays: "sponsor" and "organizer" are per-event opt-ins and are both sent to the server as payer_type "sponsor". */
type PayerChoice = "individual" | "company" | "sponsor" | "organizer";

function mapDiscountReason(reason: string | null | undefined, lang: string): string {
  const hr: Record<string, string> = {
    not_found: "Neispravan kod",
    inactive: "Ovaj kod više nije aktivan",
    not_started: "Ovaj kod još nije aktivan",
    expired: "Ovaj kod je istekao",
    max_uses_reached: "Ovaj kod je dosegnuo ograničenje upotrebe",
    invoice_not_supported: "Kodovi za popust još nisu dostupni za plaćanje bankovnim prijenosom.",
  };
  const en: Record<string, string> = {
    not_found: "Invalid code",
    inactive: "This code is no longer active",
    not_started: "This code isn't active yet",
    expired: "This code has expired",
    max_uses_reached: "This code has reached its usage limit",
    invoice_not_supported: "Discount codes aren't available for bank transfer payments yet.",
  };
  const dict = lang === "hr" ? hr : en;
  return dict[reason ?? ""] ?? (lang === "hr" ? "Neispravan kod" : "Invalid code");
}


const EU_COUNTRIES = ['AT','BE','BG','CY','CZ','DE','DK','EE','ES','FI','FR','GR','HU','IE','IT','LT','LU','LV','MT','NL','PL','PT','RO','SE','SI','SK'];

interface AttendeeRow {
  firstName: string;
  lastName: string;
  email: string;
  tierId: string;
  tierName: string;
  selectedServiceIds: Set<string>;
  requiredAttendeeIndex?: number;
  requiredOwnedAttendeeId?: string;
  /** Values of the event's configurable extra fields, keyed by field key. */
  extra?: Record<string, string>;
  /** Optional accommodation booking for this attendee (only when the event offers accommodation). */
  accommodation?: AccSelection;
  /** Shares a room that another person already booked and paid: that person's name (undefined = not chosen). */
  roommateName?: string;
}

interface OwnedTicket {
  attendee_id: string;
  ticket_tier_id: string;
  tier_name: string;
  first_name: string | null;
  last_name: string | null;
  email: string | null;
  order_status: string | null;
}

interface SuccessAttendeeInfo {
  id?: string;
  firstName: string;
  lastName: string;
  email: string;
  tierName: string;
  tierPrice: number;
  services: { name: string; price: number }[];
}

interface SuccessData {
  attendeeId: string;
  attendeeName: string;
  eventName: string;
  tierName: string;
  price: number;
  currency: string;
  payerType: PayerChoice;
  allAttendees: SuccessAttendeeInfo[];
  totalAmount: number;
  discountAmount?: number;
  isFree?: boolean;
  /** Sponsor/organizer payer: nothing to pay now, the technical organizer confirms the registration. */
  pendingConfirmation?: boolean;
  /** Extra note for the confirmation screen (e.g. a separate accommodation quote will follow). */
  notice?: string;
}

const CC_EMAIL_RE = /^[^@\s,;]+@[^@\s,;]+\.[^@\s,;]+$/;


export default function EventRegister() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const { lang, t } = useLanguage();
  const { data: event, isLoading: eventLoading, error: eventError } = useEvent(slug ?? "");
  const { data: rawTiers = [] } = useTicketTiers(event?.id);
  const { data: services = [], refetch: refetchServices } = useEventServices(event?.id);
  // Accommodation offer: an empty list (or a failed call) means the form shows nothing new.
  const { data: accOffer = [], refetch: refetchAccOffer } = useAccommodationOffer(event?.id);

  // Fetch real-time availability via RPC (capacity/sold/remaining/is_sold_out)
  const [availability, setAvailability] = useState<Array<{ tier_id: string; tier_name: string; capacity: number | null; sold: number; remaining: number | null; is_sold_out: boolean }>>([]);
  useEffect(() => {
    if (!event?.id) return;
    let cancelled = false;
    (async () => {
      const { data, error } = await supabase.rpc('get_ticket_tier_availability', { p_event_id: event.id });
      if (!cancelled && !error && data) setAvailability(data as any);
    })();
    return () => { cancelled = true; };
  }, [event?.id]);

  // Fetch GDPR contact email via RPC (falls back if event has no override)
  const [referentEmail, setReferentEmail] = useState<string>("registration@conwayo.ai");
  useEffect(() => {
    if (!event?.id) return;
    let cancelled = false;
    (async () => {
      const { data, error } = await supabase.rpc('get_event_gdpr_contact_email', { p_event_id: event.id });
      if (!cancelled && !error && data) setReferentEmail(data as string);
    })();
    return () => { cancelled = true; };
  }, [event?.id]);

  // Merge availability onto tiers (preserve price/translations from rawTiers)
  const tiers = useMemo(() => {
    return rawTiers.map(t => {
      const a = availability.find(x => x.tier_id === t.id);
      return {
        ...t,
        remaining: a ? a.remaining : null,
        sold: a ? a.sold : 0,
        is_sold_out: a ? a.is_sold_out : false,
      };
    });
  }, [rawTiers, availability]);

  const [profileLoading, setProfileLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [redirectingToStripe, setRedirectingToStripe] = useState(false);
  const [success, setSuccess] = useState<SuccessData | null>(null);
  const [currentOrderId, setCurrentOrderId] = useState<string | null>(null);
  const [invoiceSuccess, setInvoiceSuccess] = useState(false);
  const [invoiceSuccessMessage, setInvoiceSuccessMessage] = useState("");

  // Ticket quantities per tier
  const [ticketQuantities, setTicketQuantities] = useState<Record<string, number>>({});

  // Per-ticket attendee rows
  const [attendees, setAttendees] = useState<AttendeeRow[]>([]);
  const [requiredAttendeeSelections, setRequiredAttendeeSelections] = useState<Record<string, number>>({});
  const [ownedTickets, setOwnedTickets] = useState<OwnedTicket[]>([]);
  const [ownedSelections, setOwnedSelections] = useState<Record<string, string>>({});

  // Contact phone (shared)
  const [contactPhone, setContactPhone] = useState("");
  const [notificationCcEmail, setNotificationCcEmail] = useState("");
  const [notificationCcEmailError, setNotificationCcEmailError] = useState(false);
  // Company OIB lookup: values auto-filled from our database (null = nothing locked)
  const [oibLookupLoading, setOibLookupLoading] = useState(false);
  const [oibAutoFilled, setOibAutoFilled] = useState<null | { oib: string; name: string; street: string; city: string; postalCode: string; countryCode: string; countryName: string }>(null);
  const oibLookupLoggedRef = useRef(false);

  // Billing form
  const [payerType, setPayerType] = useState<PayerChoice>("individual");
  const [sponsorName, setSponsorName] = useState("");
  // Separate payer for accommodation (only when the event allows it and a room is selected)
  const [accPayer, setAccPayer] = useState<AccommodationPayer>(EMPTY_ACCOMMODATION_PAYER);
  // Document uploads in progress (submit waits for them)
  const [uploadingCount, setUploadingCount] = useState(0);
  // What the applied discount code does for accommodation (null = nothing)
  const [accCoverage, setAccCoverage] = useState<AccCodeCoverage | null>(null);
  const [payerName, setPayerName] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [companyOib, setCompanyOib] = useState("");
  const [companyOibError, setCompanyOibError] = useState(false);
  const [billingEmail, setBillingEmail] = useState("");
  const [poNumber, setPoNumber] = useState("");
  const [companyPaymentMethod, setCompanyPaymentMethod] = useState<"stripe" | "invoice">("stripe");
  const [individualPaymentMethod, setIndividualPaymentMethod] = useState<"stripe" | "invoice">("stripe");
  const [individualBillingEmail, setIndividualBillingEmail] = useState("");

  // Discount code
  const [discountCodeInput, setDiscountCodeInput] = useState("");
  const [discountCheckStatus, setDiscountCheckStatus] = useState<"idle" | "checking" | "valid" | "invalid">("idle");
  const [discountReason, setDiscountReason] = useState<string | null>(null);
  const [discountServerError, setDiscountServerError] = useState<string | null>(null);
  const [discountPreview, setDiscountPreview] = useState<{
    discount_type: string;
    discount_value: number;
    applies_to_all_tickets: boolean;
    applies_to_all_services: boolean;
    target_ticket_tier_ids: string[];
    target_event_service_ids: string[];
  } | null>(null);

  // Address
  const [street, setStreet] = useState('');
  const [city, setCity] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [countryCode, setCountryCode] = useState('HR');
  const [countryName, setCountryName] = useState('Croatia');
  const [countrySearch, setCountrySearch] = useState('');
  const [countryOpen, setCountryOpen] = useState(false);
  const countryRef = useRef<HTMLDivElement>(null);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [termsError, setTermsError] = useState(false);
  const [gdprConsentAccepted, setGdprConsentAccepted] = useState(false);
  const [gdprConsentError, setGdprConsentError] = useState(false);
  const [gdprModalOpen, setGdprModalOpen] = useState(false);
  

  // Per-attendee configurable field errors, keyed `${attendeeIndex}:${fieldKey}`
  const [extraFieldErrors, setExtraFieldErrors] = useState<Record<string, FieldError>>({});

  // Profile email for fallback
  const [profileEmail, setProfileEmail] = useState("");
  const restoredFromStorageRef = useRef(false);

  // ── Restore checkout state from sessionStorage on mount ──
  useEffect(() => {
    if (!slug || restoredFromStorageRef.current) return;
    restoredFromStorageRef.current = true;
    try {
      const saved = sessionStorage.getItem(`checkout_state_${slug}`);
      if (!saved) return;
      const s = JSON.parse(saved);
      if (s.ticketQuantities) setTicketQuantities(s.ticketQuantities);
      if (s.attendees) {
        setAttendees(s.attendees.map((a: any) => ({
          ...a,
          selectedServiceIds: new Set(a.selectedServiceIds ?? []),
        })));
      }
      if (s.payerType) setPayerType(s.payerType);
      if (s.payerName) setPayerName(s.payerName);
      if (s.companyName) setCompanyName(s.companyName);
      if (s.companyOib) setCompanyOib(s.companyOib);
      if (s.billingEmail) setBillingEmail(s.billingEmail);
      if (s.poNumber) setPoNumber(s.poNumber);
      if (s.companyPaymentMethod) setCompanyPaymentMethod(s.companyPaymentMethod);
      if (s.street) setStreet(s.street);
      if (s.city) setCity(s.city);
      if (s.postalCode) setPostalCode(s.postalCode);
      if (s.countryCode) setCountryCode(s.countryCode);
      if (s.countryName) setCountryName(s.countryName);
      if (s.contactPhone) setContactPhone(s.contactPhone);
      if (s.notificationCcEmail) setNotificationCcEmail(s.notificationCcEmail);
      if (s.sponsorName) setSponsorName(s.sponsorName);
      if (s.accPayer && typeof s.accPayer === "object") setAccPayer({ ...EMPTY_ACCOMMODATION_PAYER, ...s.accPayer });
    } catch { /* ignore corrupt data */ }
  }, [slug]);

  // ── Company OIB lookup (auto-fill from our database) ──
  useEffect(() => {
    if (payerType !== "company" || !event?.id) return;
    const oib = companyOib.trim();
    // OIB changed after an auto-fill → unlock and clear only auto-filled values
    if (oibAutoFilled && oibAutoFilled.oib !== oib) {
      const af = oibAutoFilled;
      setCompanyName(v => (v === af.name ? "" : v));
      setStreet(v => (v === af.street ? "" : v));
      setCity(v => (v === af.city ? "" : v));
      setPostalCode(v => (v === af.postalCode ? "" : v));
      if (countryCode === af.countryCode) { setCountryCode("HR"); setCountryName("Croatia"); }
      setOibAutoFilled(null);
    }
    if (!/^\d{11}$/.test(oib) || oibAutoFilled?.oib === oib) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      setOibLookupLoading(true);
      try {
        const { data, error } = await supabase.rpc("lookup_company_by_oib", { p_event_id: event.id, p_oib: oib });
        if (import.meta.env.DEV && !oibLookupLoggedRef.current) {
          oibLookupLoggedRef.current = true;
          console.debug("lookup_company_by_oib response", data);
        }
        if (cancelled || error) return;
        const row: any = Array.isArray(data) ? data[0] : data;
        if (!row || row.found === false || !row.name) return;
        const filled = {
          oib,
          name: String(row.name ?? ""),
          street: String(row.address ?? ""),
          city: String(row.city ?? ""),
          postalCode: String(row.postal_code ?? ""),
          countryCode: String(row.country_code || "HR"),
          countryName: String(row.country_name || COUNTRIES.find(c => c.code === row.country_code)?.name || "Croatia"),
        };
        setCompanyName(filled.name);
        setStreet(filled.street);
        setCity(filled.city);
        setPostalCode(filled.postalCode);
        setCountryCode(filled.countryCode);
        setCountryName(filled.countryName);
        setOibAutoFilled(filled);
      } catch {
        // silent: keep fields editable
      } finally {
        if (!cancelled) setOibLookupLoading(false);
      }
    }, 500);
    return () => { cancelled = true; clearTimeout(timer); setOibLookupLoading(false); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [companyOib, payerType, event?.id]);

  // ── Save checkout state to sessionStorage on changes ──
  useEffect(() => {
    if (!slug || !restoredFromStorageRef.current) return;
    try {
      const state = {
        ticketQuantities,
        attendees: attendees.map(a => ({
          ...a,
          selectedServiceIds: Array.from(a.selectedServiceIds),
        })),
        payerType, payerName, companyName, companyOib, billingEmail, poNumber, companyPaymentMethod,
        street, city, postalCode, countryCode, countryName, contactPhone, notificationCcEmail,
        sponsorName, accPayer,
      };
      sessionStorage.setItem(`checkout_state_${slug}`, JSON.stringify(state));
    } catch { /* storage full, ignore */ }
  }, [slug, ticketQuantities, attendees, payerType, payerName, companyName, companyOib, billingEmail, poNumber, companyPaymentMethod, street, city, postalCode, countryCode, countryName, contactPhone, notificationCcEmail, sponsorName, accPayer]);

  // Sponsor / organizer payer is a per-event opt-in: fall back when the event does not offer the saved choice.
  const regOptions = useMemo(() => parseRegistrationOptions((event as any)?.registration_options), [event]);
  useEffect(() => {
    if (!event) return;
    if ((payerType === "sponsor" && !regOptions.sponsorPayer) || (payerType === "organizer" && !regOptions.organizerPayerName)) {
      setPayerType("individual");
    }
  }, [event, payerType, regOptions]);

  // Close country dropdown on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (countryRef.current && !countryRef.current.contains(e.target as Node)) {
        setCountryOpen(false);
        setCountrySearch('');
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  // No longer redirect unauthenticated users — guest checkout is allowed

  // Auto-fill from profile (only if logged in)
  useEffect(() => {
    if (authLoading || eventLoading || !event) return;

    // If not logged in, just stop loading
    if (!user) {
      setProfileLoading(false);
      return;
    }

    const init = async () => {
      try {
        try {
          const { data: owned, error: ownedErr } = await (supabase.rpc as any)("get_my_event_tickets", { p_event_id: event.id });
          setOwnedTickets(!ownedErr && Array.isArray(owned) ? (owned as OwnedTicket[]) : []);
        } catch {
          setOwnedTickets([]);
        }



        const { data: profile } = await supabase
          .from("profiles")
          .select("first_name, last_name, email, phone, institution, address, city, postal_code, country_code, country_name")
          .eq("id", user.id)
          .maybeSingle();

        if (profile) {
          // Only overwrite fields that are still empty (sessionStorage may have restored values)
          setPayerName(prev => prev || `${profile.first_name ?? ""} ${profile.last_name ?? ""}`.trim());
          setContactPhone(prev => prev || (profile.phone ?? ""));
          setProfileEmail(profile.email ?? user.email ?? "");
          // Pre-fill address from profile only if empty
          if (profile.address) setStreet(prev => prev || profile.address!);
          if (profile.city) setCity(prev => prev || profile.city!);
          if (profile.postal_code) setPostalCode(prev => prev || profile.postal_code!);
          if (profile.country_code) {
            setCountryCode(prev => prev === 'HR' && !sessionStorage.getItem(`checkout_state_${slug}`) ? profile.country_code! : prev);
            setCountryName(prev => prev === 'Croatia' && !sessionStorage.getItem(`checkout_state_${slug}`) ? (profile.country_name ?? profile.country_code!) : prev);
          }
          setAttendees(prev => {
            if (prev.length === 0) return prev;
            const updated = [...prev];
            if (!updated[0].firstName && !updated[0].lastName) {
              updated[0] = {
                ...updated[0],
                firstName: profile.first_name ?? "",
                lastName: profile.last_name ?? "",
                email: profile.email ?? user.email ?? "",
              };
            }
            return updated;
          });
        } else {
          setProfileEmail(user.email ?? "");
        }
      } catch (err: any) {
        toast({ title: "Error loading profile", description: err.message, variant: "destructive" });
      } finally {
        setProfileLoading(false);
      }
    };

    init();
  }, [authLoading, eventLoading, user, event, slug, navigate]);

  // Rebuild rows by tier and position so changing one tier never shifts another attendee's details.
  useEffect(() => {
    const newRows: AttendeeRow[] = [];
    for (const tier of tiers) {
      const qty = ticketQuantities[tier.id] ?? 0;
      for (let i = 0; i < qty; i++) {
        const existing = attendees.filter(row => row.tierId === tier.id)[i];
        if (existing) {
          newRows.push(existing);
        } else {
          newRows.push(makeDependentRow(tier));
        }
      }
    }
    setAttendees(newRows);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ticketQuantities, tiers]);

  // When first ticket is added and profile is loaded, pre-fill first attendee
  const profileLoadedRef = useRef(false);
  useEffect(() => {
    if (profileLoading || profileLoadedRef.current) return;
    profileLoadedRef.current = true;
  }, [profileLoading]);

  const totalTickets = useMemo(() =>
    Object.values(ticketQuantities).reduce((s, q) => s + q, 0),
    [ticketQuantities]
  );

  const effectivePaymentMethod = payerType === "company" ? companyPaymentMethod : individualPaymentMethod;

  useEffect(() => {
    if (effectivePaymentMethod === "invoice") {
      setDiscountCheckStatus("idle");
      setDiscountPreview(null);
      setDiscountReason(null);
    }
  }, [effectivePaymentMethod]);

  const applyDiscountCode = async () => {
    if (!event?.id || !discountCodeInput.trim()) return;
    setDiscountCheckStatus("checking");
    setAccCoverage(null);
    const { data, error } = await supabase.rpc("validate_discount_code", {
      p_event_id: event.id,
      p_code: discountCodeInput.trim(),
    });
    const result: any = Array.isArray(data) ? data[0] : data;
    if (error || !result?.valid) {
      setDiscountCheckStatus("invalid");
      setDiscountReason(result?.reason ?? null);
      setDiscountPreview(null);
    } else {
      setDiscountCheckStatus("valid");
      setDiscountReason(null);
      setDiscountPreview({
        discount_type: result.discount_type,
        discount_value: Number(result.discount_value),
        applies_to_all_tickets: result.applies_to_all_tickets,
        applies_to_all_services: result.applies_to_all_services,
        target_ticket_tier_ids: result.target_ticket_tier_ids ?? [],
        target_event_service_ids: result.target_event_service_ids ?? [],
      });
      // Does the code also discount accommodation? Display only; the server applies the real discount.
      try {
        const { data: cov, error: covErr } = await (supabase.rpc as any)("acc_code_coverage", {
          p_event_id: event.id,
          p_code: discountCodeInput.trim(),
        });
        setAccCoverage(covErr ? null : parseAccCodeCoverage(cov));
      } catch {
        setAccCoverage(null);
      }
    }
  };

  // Estimated (display-only, non-authoritative) discount
  const estimatedDiscount = useMemo(() => {
    if (!discountPreview || discountCheckStatus !== "valid") return 0;
    let total = 0;
    const computeLine = (baseAmount: number, matches: boolean) => {
      if (!matches || baseAmount <= 0) return 0;
      const raw = discountPreview.discount_type === "percentage"
        ? (baseAmount * discountPreview.discount_value) / 100
        : discountPreview.discount_value;
      return Math.min(Math.max(raw, 0), baseAmount);
    };
    tiers.forEach(tier => {
      const qty = ticketQuantities[tier.id] ?? 0;
      if (qty === 0) return;
      const matches = discountPreview.applies_to_all_tickets || discountPreview.target_ticket_tier_ids.includes(tier.id);
      total += computeLine((tier.price ?? 0) * qty, matches);
    });
    attendees.forEach(att => {
      services.filter(s => att.selectedServiceIds.has(s.id)).forEach(svc => {
        const matches = discountPreview.applies_to_all_services || discountPreview.target_event_service_ids.includes(svc.id);
        total += computeLine(Number(svc.price), matches);
      });
    });
    return total;
  }, [discountPreview, discountCheckStatus, tiers, ticketQuantities, attendees, services]);



  if (eventLoading) return <EventPageSkeleton />;
  if (eventError || !event) return <EventNotFound slug={slug} errorMessage={eventError?.message} />;

  if (event.status !== "active") {
    return (
      <div className="min-h-screen flex flex-col">
        <ConvwayoHeader showBackToEvents />
        <div className="flex flex-1 items-center justify-center px-4">
          <div className="text-center space-y-3">
            <h1 className="text-2xl font-bold text-foreground">{t("event.notAvailable")}</h1>
            <p className="text-muted-foreground">{t("event.notAvailableDesc")}</p>
          </div>
        </div>
      </div>
    );
  }

  const isSimpleFreeRegistration =
    tiers.length === 1 &&
    Number(tiers[0].price) === 0 &&
    Array.isArray((event as any).required_attendee_fields) &&
    (event as any).required_attendee_fields.length > 0;

  if (isSimpleFreeRegistration) {
    return <SimpleFreeRegistrationForm event={event} tier={tiers[0]} />;
  }

  const currency = event.currency ?? "EUR";

  // Configurable per-attendee fields (empty for events that configure none).
  // Institution is skipped for company payers: the company name is stored there instead.
  const extraFields = getExtraAttendeeFields(event as any).filter(
    f => !(f.key === "institution" && payerType === "company")
  );
  const phoneConfigured = extraFields.some(f => f.key === "phone");
  // A workshop row linked to a cart attendee is the same person: reuse that attendee's values.
  const extraSourceIndex = (idx: number): number => {
    const att = attendees[idx];
    const requiredId = tiers.find(tier => tier.id === att?.tierId)?.requires_tier_id;
    if (!att || !requiredId || att.requiredOwnedAttendeeId || att.requiredAttendeeIndex === undefined) return idx;
    const required = attendees.filter(row => row.tierId === requiredId)[att.requiredAttendeeIndex];
    const srcIdx = required ? attendees.indexOf(required) : -1;
    return srcIdx >= 0 ? srcIdx : idx;
  };
  // Fields that apply to a row: conditional fields depend on the row's other answers and on the ticket tiers
  // of that person (the row itself plus workshop rows linked to it).
  const extraFieldsFor = (idx: number) =>
    visibleAttendeeFields(
      extraFields,
      attendees[idx]?.extra,
      attendees.flatMap((row, i) => (extraSourceIndex(i) === idx ? [row.tierId] : [])),
    );
  const isThirdPartyPayer = payerType === "sponsor" || payerType === "organizer";
  const trackUpload = (uploading: boolean) => setUploadingCount(c => Math.max(0, c + (uploading ? 1 : -1)));
  const updateAttendeeExtra = (index: number, key: string, value: string) => {
    setAttendees(prev => prev.map((row, i) => i === index ? { ...row, extra: { ...(row.extra ?? {}), [key]: value } } : row));
    setExtraFieldErrors(prev => {
      if (!prev[`${index}:${key}`]) return prev;
      const next = { ...prev };
      delete next[`${index}:${key}`];
      return next;
    });
  };
  

  const makeDependentRow = (tier: typeof tiers[number], ownedOverride?: OwnedTicket): AttendeeRow => {
    const ownedId = ownedOverride?.attendee_id ?? ownedSelections[tier.id];
    const owned = ownedOverride ?? (ownedId ? ownedTickets.find(o => o.attendee_id === ownedId && o.ticket_tier_id === tier.requires_tier_id) : undefined);
    if (tier.requires_tier_id && owned) {
      return { firstName: owned.first_name ?? "", lastName: owned.last_name ?? "", email: owned.email ?? "", tierId: tier.id, tierName: tier.name, selectedServiceIds: new Set(), requiredOwnedAttendeeId: owned.attendee_id };
    }
    const selectedIndex = requiredAttendeeSelections[tier.id] ?? 0;
    const required = attendees.filter(row => row.tierId === tier.requires_tier_id)[selectedIndex];
    return { firstName: required?.firstName ?? "", lastName: required?.lastName ?? "", email: required?.email ?? "", tierId: tier.id, tierName: tier.name, selectedServiceIds: new Set(), requiredAttendeeIndex: tier.requires_tier_id ? selectedIndex : undefined };
  };

  const setTierQty = (tierId: string, delta: number) => {
    const tier = tiers.find(t => t.id === tierId);
    if (!tier) return;
    const current = ticketQuantities[tierId] ?? 0;
    const max = tier.remaining !== null && tier.remaining !== undefined ? tier.remaining : Infinity;
    const next = Math.max(0, Math.min(max, current + delta));
    if (next === current) return;
    let ownedFallback: OwnedTicket | undefined;
    if (delta > 0 && tier.requires_tier_id && !ownedSelections[tierId] &&
        ((ticketQuantities[tier.requires_tier_id] ?? 0) <= (requiredAttendeeSelections[tierId] ?? 0))) {
      ownedFallback = ownedTickets.find(o => o.ticket_tier_id === tier.requires_tier_id);
      if (!ownedFallback) return;
    }

    const quantities = { ...ticketQuantities, [tierId]: next };
    let rows = attendees.filter(row => row.tierId !== tierId);
    const ownRows = attendees.filter(row => row.tierId === tierId).slice(0, next);
    if (next > current) {
      ownRows.push(makeDependentRow(tier, ownedFallback));
    }
    rows = [...rows, ...ownRows];
    // Prune dependent tickets transitively whenever their selected prerequisite disappears.
    // Rows linked to an already-owned ticket are never pruned.
    const removedPrerequisites = new Set<string>();
    let changed = true;
    while (changed) {
      changed = false;
      for (const dependent of tiers.filter(t => t.requires_tier_id)) {
        const valid = rows.filter(row => row.tierId === dependent.id && (
          !!row.requiredOwnedAttendeeId ||
          (row.requiredAttendeeIndex !== undefined &&
            row.requiredAttendeeIndex < (quantities[dependent.requires_tier_id ?? ""] ?? 0))));
        if (valid.length < (quantities[dependent.id] ?? 0)) {
          const required = tiers.find(t => t.id === dependent.requires_tier_id);
          if (required) removedPrerequisites.add(required.name.trim());
          quantities[dependent.id] = valid.length;
          rows = rows.filter(row => row.tierId !== dependent.id).concat(valid);
          changed = true;
        }
      }
    }
    setAttendees(tiers.flatMap(t => rows.filter(row => row.tierId === t.id)));
    setTicketQuantities(quantities);
    for (const name of removedPrerequisites) {
      toast({ title: lang === "hr" ? `Uklonjene su radionice koje zahtijevaju ${name}` : `Workshops requiring ${name} were removed` });
    }
  };

  const updateAttendee = (index: number, field: keyof Pick<AttendeeRow, 'firstName' | 'lastName' | 'email'>, value: string) => {
    setAttendees(prev => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      const baseIndex = updated.slice(0, index).filter(row => row.tierId === updated[index].tierId).length;
      return updated.map((row, rowIndex) =>
        rowIndex !== index && !row.requiredOwnedAttendeeId && tiers.find(tier => tier.id === row.tierId)?.requires_tier_id === updated[index].tierId && row.requiredAttendeeIndex === baseIndex
          ? { ...row, [field]: value }
          : row
      );
    });
  };

  const selectRequiredAttendee = (index: number, value: string) => {
    const tier = tiers.find(t => t.id === attendees[index]?.tierId);
    if (value.startsWith("o:")) {
      const owned = ownedTickets.find(o => o.attendee_id === value.slice(2) && o.ticket_tier_id === tier?.requires_tier_id);
      if (!owned) return;
      setAttendees(prev => prev.map((row, rowIndex) => rowIndex === index
        ? { ...row, requiredAttendeeIndex: undefined, requiredOwnedAttendeeId: owned.attendee_id, firstName: owned.first_name ?? "", lastName: owned.last_name ?? "", email: owned.email ?? "" }
        : row));
      return;
    }
    const requiredIndex = Number(value.slice(2));
    const required = attendees.filter(row => row.tierId === tier?.requires_tier_id)[requiredIndex];
    if (!required) return;
    setAttendees(prev => prev.map((row, rowIndex) => rowIndex === index
      ? { ...row, requiredAttendeeIndex: requiredIndex, requiredOwnedAttendeeId: undefined, firstName: required.firstName, lastName: required.lastName, email: required.email }
      : row));
  };

  const toggleAttendeeService = (index: number, serviceId: string) => {
    const svcInfo = services.find(s => s.id === serviceId);
    if (svcInfo?.is_sold_out) return;
    setAttendees(prev => {
      const updated = [...prev];
      const newSet = new Set(updated[index].selectedServiceIds);
      if (!newSet.has(serviceId) && svcInfo && svcInfo.remaining !== null) {
        const taken = prev.filter(a => a.selectedServiceIds.has(serviceId)).length;
        if (taken >= svcInfo.remaining) return prev;
      }
      if (newSet.has(serviceId)) {
        newSet.delete(serviceId);
      } else {
        newSet.add(serviceId);
      }
      updated[index] = { ...updated[index], selectedServiceIds: newSet };
      return updated;
    });
  };

  // ── Accommodation (only when the event offers it) ──
  const accLang = lang === "hr" ? "hr" : "en";
  const accOffered = accOffer.length > 0;
  // A workshop row linked to a cart attendee is the same person: the room is booked on the main row.
  const accEligible = (idx: number) => extraSourceIndex(idx) === idx;
  const accSelections = attendees.map((a, idx) => (accOffered && accEligible(idx) ? a.accommodation : undefined));
  const accResolved = accSelections.map(sel => resolveSelection(accOffer, sel));
  const accOthers = (idx: number): AccPoolUse[] =>
    accResolved.flatMap((r, i) => (r && i !== idx ? [toPoolUse(r, accSelections[i]!)] : []));
  const setAttendeeAccommodation = (index: number, next: AccSelection | undefined) => {
    // Booking a room and sharing someone else's room exclude each other.
    setAttendees(prev => prev.map((row, i) => (i === index ? { ...row, accommodation: next, ...(next ? { roommateName: undefined } : {}) } : row)));
  };
  const setAttendeeRoommate = (index: number, name: string | undefined) => {
    setAttendees(prev => prev.map((row, i) => (i === index
      ? { ...row, roommateName: name, ...(name !== undefined ? { accommodation: undefined } : {}) }
      : row)));
  };
  const roommateFor = (idx: number): string | undefined =>
    regOptions.roommateNote && accOffered && accEligible(idx) && !accSelections[idx] ? attendees[idx]?.roommateName : undefined;
  const accSuccessLines = (a: AttendeeRow | undefined): { name: string; price: number }[] => {
    // Billed to a separate payer: not part of this order, the confirmation shows a note instead.
    if (accSeparate) return [];
    const idx = a ? attendees.indexOf(a) : -1;
    const r = idx >= 0 ? accResolved[idx] : null;
    return r ? [{ name: selectionSummary(r, accSelections[idx]!, accLang), price: r.total }] : [];
  };
  const accommodationTotal = accResolved.reduce((sum, r) => sum + (r?.total ?? 0), 0);
  const accRoomSelected = accResolved.some(r => !!r);
  // Accommodation on a separate order for another payer: it is then not part of this payer's total.
  const accPayerOffered = regOptions.accommodationPayer && accRoomSelected;
  const accSeparate = accPayerOffered && accPayer.enabled;
  // Display-only accommodation discount of the applied code (the server computes the real one).
  const accDiscount = discountCheckStatus === "valid" && accCoverage
    ? Math.round(accResolved.reduce((sum, r) => sum + accommodationDiscount(r, accCoverage), 0) * 100) / 100
    : 0;

  // Compute totals
  const ticketTotal = tiers.reduce((sum, tier) => {
    return sum + (tier.price ?? 0) * (ticketQuantities[tier.id] ?? 0);
  }, 0);
  const servicesTotal = attendees.reduce((sum, att) => {
    return sum + services
      .filter(s => att.selectedServiceIds.has(s.id))
      .reduce((s, svc) => s + Number(svc.price), 0);
  }, 0);
  const grandTotal = ticketTotal + servicesTotal + (accSeparate ? 0 : accommodationTotal);
  const totalDiscount = estimatedDiscount + (accSeparate ? 0 : accDiscount);
  // Sponsor / organizer payers are never free automatically.
  const isFreeAfterDiscount = !isThirdPartyPayer && discountCheckStatus === "valid" && totalDiscount > 0 && grandTotal - totalDiscount <= 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (totalTickets === 0) {
      toast({ title: "Please select at least one ticket", variant: "destructive" });
      return;
    }

    // Validate all attendees
    const incomplete = attendees.some(a => !a.firstName.trim() || !a.lastName.trim() || !a.email.trim());
    if (incomplete) {
      toast({ title: "Please fill in details for all attendees", description: "Every ticket requires a first name, last name, and email.", variant: "destructive" });
      return;
    }

    const invalidDependency = attendees.find(att => {
      const requiredId = tiers.find(tier => tier.id === att.tierId)?.requires_tier_id;
      if (!requiredId) return false;
      const email = att.email.trim().toLowerCase();
      if (att.requiredOwnedAttendeeId) {
        const owned = ownedTickets.find(o => o.attendee_id === att.requiredOwnedAttendeeId && o.ticket_tier_id === requiredId);
        return !owned || (owned.email ?? "").trim().toLowerCase() !== email;
      }
      const requiredAttendee = attendees.filter(row => row.tierId === requiredId)[att.requiredAttendeeIndex ?? -1];
      return !requiredAttendee || requiredAttendee.email.trim().toLowerCase() !== email;
    });
    if (invalidDependency) {
      toast({ title: lang === "hr" ? "Radionica mora imati istu e-mail adresu kao odabrana obavezna ulaznica." : "The workshop attendee must use the same email as the selected required ticket attendee.", variant: "destructive" });
      return;
    }

    if (extraFields.length > 0) {
      const fieldErrors: Record<string, FieldError> = {};
      attendees.forEach((_, idx) => {
        if (extraSourceIndex(idx) !== idx) return;
        for (const f of extraFieldsFor(idx)) {
          const err = validateAttendeeFieldValue(f, attendees[idx].extra?.[f.key]);
          if (err) fieldErrors[`${idx}:${f.key}`] = err;
        }
      });
      setExtraFieldErrors(fieldErrors);
      if (Object.keys(fieldErrors).length > 0) {
        toast({ title: lang === "hr" ? "Provjerite označena polja sudionika." : "Please check the highlighted attendee fields.", variant: "destructive" });
        return;
      }
    }

    const accProblemIdx = accSelections.findIndex((sel, idx) => !!sel && selectionError(accOffer, sel, accOthers(idx)) !== null);
    if (accProblemIdx >= 0) {
      toast({
        title: lang === "hr"
          ? `Dovršite odabir smještaja za ulaznicu #${accProblemIdx + 1} ili ga uklonite.`
          : `Please complete the accommodation choice for ticket #${accProblemIdx + 1} or remove it.`,
        variant: "destructive",
      });
      return;
    }

    const roommateProblemIdx = attendees.findIndex((_, idx) => roommateFor(idx) !== undefined && !roommateFor(idx)!.trim());
    if (roommateProblemIdx >= 0) {
      toast({
        title: lang === "hr"
          ? `Upišite ime i prezime osobe s kojom dijelite sobu (ulaznica #${roommateProblemIdx + 1}).`
          : `Enter the first and last name of your roommate (ticket #${roommateProblemIdx + 1}).`,
        variant: "destructive",
      });
      return;
    }

    if (uploadingCount > 0) {
      toast({ title: lang === "hr" ? "Pričekajte da se dokument učita." : "Please wait for the document to finish uploading.", variant: "destructive" });
      return;
    }

    if (payerType === "sponsor" && !sponsorName.trim()) {
      toast({ title: lang === "hr" ? "Upišite naziv sponzora." : "Enter the sponsor name.", variant: "destructive" });
      return;
    }
    if (accSeparate) {
      const accPayerProblem = accommodationPayerError(accPayer, accLang);
      if (accPayerProblem) {
        toast({ title: accPayerProblem, variant: "destructive" });
        return;
      }
    }

    if (notificationCcEmail.trim() && !CC_EMAIL_RE.test(notificationCcEmail.trim())) {
      setNotificationCcEmailError(true);
      toast({ title: t("register.notificationCcEmailError"), variant: "destructive" });
      return;
    }

    if (payerType === "individual" && !payerName.trim()) {
      toast({ title: "Payer name is required", variant: "destructive" });
      return;
    }
    if (payerType === "company" && !companyName.trim()) {
      toast({ title: "Company name is required for company billing", variant: "destructive" });
      return;
    }
    if (payerType === "company" && !(billingEmail || attendees[0]?.email)?.trim()) {
      toast({ title: "Billing email is required for company billing", variant: "destructive" });
      return;
    }
    // OIB obavezan za HR tvrtke
    if (payerType === "company" && countryCode === "HR" && !companyOib.trim()) {
      toast({ title: "OIB je obavezan za hrvatska poduzeća.", variant: "destructive" });
      return;
    }
    if (payerType === "company" && companyOib.trim().length > 20) {
      setCompanyOibError(true);
      toast({ title: t("register.oibTooLong"), variant: "destructive" });
      return;
    }
    if (payerType === "company" && countryCode === "HR" && !/^\d{11}$/.test(companyOib.trim())) {
      toast({ title: "OIB mora imati točno 11 znamenki.", variant: "destructive" });
      return;
    }

    // VAT ID obavezan za EU tvrtke (sve europske države osim HR)
    if (payerType === "company" && EU_COUNTRIES.includes(countryCode) && !companyOib.trim()) {
      toast({ title: "VAT ID is required for EU companies.", variant: "destructive" });
      return;
    }
    if (payerType === "company" && (!street.trim() || !city.trim() || !postalCode.trim())) {
      toast({ title: "Please fill in your complete address (street, city, postal code).", variant: "destructive" });
      return;
    }
    if (!termsAccepted) {
      setTermsError(true);
      toast({ title: "Please accept the Terms of Purchase to continue.", variant: "destructive" });
      return;
    }
    if (!gdprConsentAccepted) {
      setGdprConsentError(true);
      toast({ title: "Please consent to the processing of your personal data to continue.", variant: "destructive" });
      return;
    }

    setSubmitting(true);
    try {
      const { data, error } = await supabase.functions.invoke("create-order", {
        body: {
          event_id: event.id,
          payer_type: isThirdPartyPayer ? "sponsor" : payerType,
          ...(payerType === "organizer" ? { payer_is_organizer: true } : {}),
          ...(accSeparate
            ? {
                accommodation_payer: accPayer.type === "sponsor"
                  ? { type: "sponsor", name: accPayer.name.trim() }
                  : {
                      type: "company",
                      name: accPayer.name.trim(),
                      oib: accPayer.oib.trim(),
                      address: accPayer.address.trim(),
                      city: accPayer.city.trim(),
                      postal_code: accPayer.postalCode.trim(),
                      country_code: accPayer.countryCode,
                      country_name: COUNTRIES.find(c => c.code === accPayer.countryCode)?.name ?? accPayer.countryCode,
                      billing_email: accPayer.billingEmail.trim(),
                    },
              }
            : {}),
          lang,
          attendees: attendees.map((a, idx) => {
            const base = {
              first_name: a.firstName,
              last_name: a.lastName,
              email: a.email,
              phone: contactPhone || null,
              ticket_tier_id: a.tierId,
              services: Array.from(a.selectedServiceIds).map(sid => ({ service_id: sid, quantity: 1 })),
              ...(accResolved[idx]
                ? {
                    accommodation: {
                      rate_id: accSelections[idx]!.rateId,
                      check_in: accSelections[idx]!.checkIn,
                      check_out: accSelections[idx]!.checkOut,
                      ...(accResolved[idx]!.rate.occupancy === 2 && accSelections[idx]!.secondGuestName.trim()
                        ? { second_guest_name: accSelections[idx]!.secondGuestName.trim() }
                        : {}),
                    },
                    country_code: accSelections[idx]!.countryCode || "HR",
                  }
                : {}),
              ...(roommateFor(idx) !== undefined ? { roommate_name: roommateFor(idx)!.trim() } : {}),
            };
            if (extraFields.length === 0) return base;
            // Only fields that apply to this row (its answers and its own ticket tier) are sent.
            const sourceExtra = attendees[extraSourceIndex(idx)]?.extra;
            const extra = buildAttendeePayload(sourceExtra, visibleAttendeeFields(extraFields, sourceExtra, a.tierId));
            const has = (k: string) => extraFields.some(f => f.key === k);
            return {
              ...base,
              ...(has("phone") ? { phone: extra.phone || contactPhone || null } : {}),
              ...(has("oib") ? { oib: extra.oib } : {}),
              ...(has("institution") ? { institution: extra.institution } : {}),
              ...(has("specialty") ? { specialty: extra.specialty } : {}),
              ...(extraFields.some(f => !f.predefined) ? { custom_fields: extra.custom_fields } : {}),
            };
          }),
          payer_address: street,
          payer_city: city,
          payer_postal_code: postalCode,
          payer_country_code: countryCode,
          payer_country_name: countryName,
          payer_name: payerType === "company" ? companyName : payerType === "sponsor" ? sponsorName.trim() : payerType === "organizer" ? undefined : payerName,
          company_name: payerType === "company" ? companyName : undefined,
          company_oib: payerType === "company" ? companyOib : undefined,
          billing_email: payerType === "company"
            ? (billingEmail || attendees[0]?.email)
            : (individualBillingEmail || attendees[0]?.email),
          po_number: payerType === "company" ? poNumber : undefined,
          payment_method: isThirdPartyPayer ? "invoice" : payerType === "company" ? companyPaymentMethod : individualPaymentMethod,
          profile_id: user?.id || null,
          terms_accepted: true,
          terms_accepted_at: new Date().toISOString(),
          gdpr_consent_given: true,
          gdpr_consent_at: new Date().toISOString(),
          discount_code: discountCheckStatus === "valid" ? discountCodeInput.trim() : undefined,
          notification_cc_email: notificationCcEmail.trim(),
        },
      });

      if (error || !data?.success) {
        let message = data?.error || error?.message || "Registration failed";
        let response: any = data;
        if (!data?.error && error && "context" in error && error.context instanceof Response) {
          response = await error.context.clone().json().catch(() => null);
          message = response?.error || message;
        }
        if (response?.reason) {
          setDiscountCheckStatus("invalid");
          setDiscountReason(response.reason);
          setDiscountServerError(response.error || null);
          toast({ title: response.error || mapDiscountReason(response.reason, lang), variant: "destructive" });
          return;
        }
        if (typeof response?.code === "string" && response.code.startsWith("ACC_")) {
          toast({ title: accErrorMessage(response.code, response.detail, accLang), variant: "destructive" });
          // Availability or the offer itself changed: reload it so the form shows the current state.
          refetchAccOffer();
          return;
        }
        throw new Error(message);
      }

      if (data.discount_skip_reason) {
        toast({
          title: lang === "hr" ? "Kod za popust nije primijenjen" : "Discount code not applied",
          description: mapDiscountReason(data.discount_skip_reason, lang),
          variant: "destructive",
        });
      }

      const serverTotal = Number(data.total_amount ?? grandTotal);
      const discountAmount = typeof data.discount_applied === "number"
        ? data.discount_applied
        : Number(data.discount_applied?.amount ?? data.discount_applied?.discount_amount ?? Math.max(0, grandTotal - serverTotal));

      // Accommodation on a separate order: tell the user a separate quote follows.
      const accNotice = data.accommodation_order_id
        ? (lang === "hr"
            ? `Smještaj se vodi kao zasebna narudžba${data.accommodation_order_number ? ` #${data.accommodation_order_number}` : ""}. Platitelju smještaja bit će poslana zasebna ponuda za smještaj.`
            : `Accommodation is handled as a separate order${data.accommodation_order_number ? ` #${data.accommodation_order_number}` : ""}. A separate quote for the accommodation will be sent to the accommodation payer.`)
        : undefined;

      // Sponsor / organizer payer: no quote and no card payment here — the technical organizer confirms it.
      if (isThirdPartyPayer) {
        setCurrentOrderId(data.order_id);
        setSuccess({
          attendeeId: data.primary_attendee_id,
          attendeeName: `${attendees[0]?.firstName} ${attendees[0]?.lastName}`,
          eventName: event.name,
          tierName: attendees[0]?.tierName ?? "Ticket",
          price: serverTotal,
          currency,
          payerType,
          allAttendees: attendees.map(a => ({
            firstName: a.firstName,
            lastName: a.lastName,
            email: a.email,
            tierName: a.tierName,
            tierPrice: tiers.find(t => t.id === a.tierId)?.price ?? 0,
            services: services.filter(s => a.selectedServiceIds.has(s.id)).map(s => ({ name: s.name, price: Number(s.price) })).concat(accSuccessLines(a)),
          })),
          totalAmount: serverTotal,
          discountAmount,
          pendingConfirmation: true,
          notice: accNotice,
        });
        if (slug) sessionStorage.removeItem(`checkout_state_${slug}`);
        return;
      }

      if (data.free === true) {
        const freeAtts: SuccessAttendeeInfo[] = attendees.map((a, idx) => ({
          id: data.attendee_ids?.[idx],
          firstName: a.firstName,
          lastName: a.lastName,
          email: a.email,
          tierName: a.tierName,
          tierPrice: tiers.find(t => t.id === a.tierId)?.price ?? 0,
          services: services.filter(s => a.selectedServiceIds.has(s.id)).map(s => ({ name: s.name, price: Number(s.price) })).concat(accSuccessLines(a)),
        }));
        setCurrentOrderId(data.order_id);
        setSuccess({
          attendeeId: data.primary_attendee_id,
          attendeeName: `${attendees[0]?.firstName} ${attendees[0]?.lastName}`,
          eventName: event.name,
          tierName: attendees[0]?.tierName ?? "Ticket",
          price: 0,
          currency,
          payerType,
          allAttendees: freeAtts,
          totalAmount: 0,
          discountAmount,
          isFree: true,
          notice: accNotice,
        });
        if (slug) sessionStorage.removeItem(`checkout_state_${slug}`);
        return;
      }

      if (
        (payerType === "company" && companyPaymentMethod === "invoice") ||
        (payerType === "individual" && individualPaymentMethod === "invoice")
      ) {
        // INVOICE flow — call create-invoice-registration
        const { data: invoiceResult, error: invoiceError } = await supabase.functions.invoke(
          "create-invoice-registration",
          {
            body: {
              order_id: data.order_id,
              event_id: event.id,
              first_name: attendees[0]?.firstName,
              last_name: attendees[0]?.lastName,
              email: attendees[0]?.email,
              phone: contactPhone || null,
              profile_id: user?.id ?? null,
              company_name: companyName,
              company_oib: companyOib || null,
              payer_address: street,
              payer_city: city,
              payer_postal_code: postalCode,
              payer_country_code: countryCode,
              payer_country_name: countryName,
              bc_posting_zone: getCountryZone(countryCode),
              company_address: street,
              company_city: city,
              company_postal_code: postalCode,
              company_country_code: countryCode,
              company_country_name: countryName,
              payer_type: payerType,
              billing_email: payerType === "company"
                ? (billingEmail || attendees[0]?.email)
                : (individualBillingEmail || attendees[0]?.email),
              po_number: poNumber || null,
              tickets: tiers
                .filter(t => (ticketQuantities[t.id] ?? 0) > 0)
                .map(t => ({ ticket_tier_id: t.id, quantity: ticketQuantities[t.id] })),
              services: [],
              lang: lang,
            },
          },
        );

        if (invoiceError || !invoiceResult?.success) {
          setInvoiceSuccessMessage("Invoice request received! Payment email could not be sent — please contact support.");
        } else {
          setInvoiceSuccessMessage("Quote created! Payment instructions have been sent to your email.");
        }
        const allAtts: SuccessAttendeeInfo[] = attendees.map(a => {
          const tier = tiers.find(t => t.id === a.tierId);
          return {
            firstName: a.firstName,
            lastName: a.lastName,
            email: a.email,
            tierName: a.tierName,
            tierPrice: tier?.price ?? 0,
            services: services.filter(s => a.selectedServiceIds.has(s.id)).map(s => ({ name: s.name, price: Number(s.price) })).concat(accSuccessLines(a)),
          };
        });
        setSuccess({
          attendeeId: data.primary_attendee_id,
          attendeeName: `${attendees[0]?.firstName} ${attendees[0]?.lastName}`,
          eventName: event.name,
          tierName: attendees[0]?.tierName ?? "Ticket",
          price: data.total_amount ?? grandTotal,
          currency,
          payerType,
          allAttendees: allAtts,
          totalAmount: data.total_amount ?? grandTotal,
          discountAmount,
          notice: accNotice,
        });
        setInvoiceSuccess(true);
        if (slug) sessionStorage.removeItem(`checkout_state_${slug}`);
        return;
      }

      const allAtts: SuccessAttendeeInfo[] = (data.attendee_ids || []).map((id: string, idx: number) => {
        const a = attendees[idx];
        const tier = tiers.find(t => t.id === a?.tierId);
        return {
          id,
          firstName: a?.firstName ?? "",
          lastName: a?.lastName ?? "",
          email: a?.email ?? "",
          tierName: a?.tierName ?? "Ticket",
          tierPrice: tier?.price ?? 0,
          services: a ? services.filter(s => a.selectedServiceIds.has(s.id)).map(s => ({ name: s.name, price: Number(s.price) })).concat(accSuccessLines(a)) : [],
        };
      });
      // Fallback if edge function doesn't return attendee_ids array
      if (allAtts.length === 0) {
        attendees.forEach(a => {
          const tier = tiers.find(t => t.id === a.tierId);
          allAtts.push({
            firstName: a.firstName,
            lastName: a.lastName,
            email: a.email,
            tierName: a.tierName,
            tierPrice: tier?.price ?? 0,
            services: services.filter(s => a.selectedServiceIds.has(s.id)).map(s => ({ name: s.name, price: Number(s.price) })).concat(accSuccessLines(a)),
          });
        });
      }
      const successData: SuccessData = {
        attendeeId: data.primary_attendee_id,
        attendeeName: `${attendees[0]?.firstName} ${attendees[0]?.lastName}`,
        eventName: event.name,
        tierName: attendees[0]?.tierName ?? "Ticket",
        price: data.total_amount ?? grandTotal,
        currency,
        payerType,
        allAttendees: allAtts,
        totalAmount: data.total_amount ?? grandTotal,
        discountAmount,
        notice: accNotice,
      };
      setCurrentOrderId(data.order_id);
      setSuccess(successData);
      // Clear sessionStorage after successful order creation
      if (slug) sessionStorage.removeItem(`checkout_state_${slug}`);
      // Don't auto-redirect to Stripe — user clicks PAY NOW on OrderConfirmation
    } catch (err: any) {
      const message = err.message ?? "Registration failed";
      if (String(message).includes("SERVICE_FULL")) {
        toast({
          title: lang === "hr"
            ? "Jedna od odabranih radionica se upravo popunila. Osvježite stranicu i odaberite drugu."
            : "One of the selected workshops just filled up. Please refresh and choose another.",
          variant: "destructive",
        });
        refetchServices();
        return;
      }
      toast({ title: message.includes("TIER_DEPENDENCY") ? message : "Registration failed", description: message.includes("TIER_DEPENDENCY") ? undefined : message, variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  const triggerStripeCheckout = async (attendeeId?: string, orderId?: string) => {
    const aid = attendeeId || success?.attendeeId;
    if (!aid || !event) return;

    const oid = orderId || currentOrderId || undefined;

    setRedirectingToStripe(true);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData?.session?.access_token;

      const res = await fetch(
        `https://yqusqfdaikkvvjflgmmh.supabase.co/functions/v1/create-checkout`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : { Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}` }),
          },
          body: JSON.stringify({
            attendeeId: aid,
            eventId: event.id,
            orderId: oid,
            slug,
            payer_type: payerType,
            payer_address: street,
            payer_city: city,
            payer_postal_code: postalCode,
            payer_country_code: countryCode,
            payer_country_name: countryName,
            bc_posting_zone: getCountryZone(countryCode),
            // Company billing metadata
            ...(payerType === "company" ? {
              company_name: companyName,
              company_oib: companyOib,
              billing_email: billingEmail || attendees[0]?.email,
              payer_name: companyName,
              po_number: poNumber || undefined,
              contact_phone: contactPhone || undefined,
            } : {}),
          }),
        },
      );

      const result = await res.json();

      if (result.free) {
        toast({ title: "Free ticket activated!" });
        navigate(`/event/${slug}/dashboard`);
        return;
      }

      if (result.url) {
        window.location.href = result.url;
      } else {
        throw new Error(result.error || "Failed to create checkout session");
      }
    } catch (err: any) {
      toast({ title: "Payment redirect failed", description: err.message, variant: "destructive" });
    } finally {
      setRedirectingToStripe(false);
    }
  };

  // ── Invoice success view ──
  if (invoiceSuccess && success) {
    return (
      <OrderConfirmation
        eventName={event.name}
        eventDate={event.start_date}
        eventEndDate={event.end_date}
        venueName={event.venue_name}
        locationCity={event.location_city}
        currency={currency}
        attendees={success.allAttendees}
        totalAmount={success.totalAmount}
        payerType="company"
        slug={slug!}
        invoiceMessage={invoiceSuccessMessage}
        paymentDueDays={event.payment_due_days}
        billingEmail={billingEmail || attendees[0]?.email}
        companyName={companyName}
        discountAmount={success.discountAmount}
        notice={success.notice}
      />
    );
  }

  // ── Success view (Stripe flow / free) ──
  if (success) {
    return (
      <OrderConfirmation
        eventName={event.name}
        eventDate={event.start_date}
        eventEndDate={event.end_date}
        venueName={event.venue_name}
        locationCity={event.location_city}
        currency={currency}
        attendees={success.allAttendees}
        totalAmount={success.totalAmount}
        payerType="individual"
        slug={slug!}
        discountAmount={success.discountAmount}
        isPaid={success.isFree}
        freeMessage={success.isFree ? (lang === "hr" ? "Kotizacija je besplatna — ulaznica je poslana na email" : "Registration is free — your ticket has been sent to your email") : undefined}
        redirectingToStripe={redirectingToStripe}
        onPayNow={success.isFree || success.pendingConfirmation ? undefined : () => triggerStripeCheckout()}
        notice={success.notice}
        pendingConfirmation={success.pendingConfirmation
          ? {
              title: lang === "hr" ? "Prijava je zaprimljena" : "Registration received",
              message: lang === "hr"
                ? "Vaša prijava je zaprimljena. Tehnički organizator će je potvrditi i javiti vam se e-mailom."
                : "Your registration has been received. The technical organizer will confirm it and contact you by e-mail.",
              badge: lang === "hr" ? "Čeka potvrdu" : "Awaiting confirmation",
            }
          : undefined}
      />
    );
  }

  // ── Address fields block ──
  const addressLocked = payerType === "company" && !!oibAutoFilled;
  const addressFieldsBlock = (
    <div className="space-y-3 mt-3 sm:col-span-2">
      <div>
        <label className="block text-sm font-medium text-muted-foreground mb-1">
          {t("register.streetAddress")} <span className="text-destructive">*</span>
        </label>
        <input
          type="text"
          value={street}
          onChange={e => setStreet(e.target.value)}
          readOnly={addressLocked} disabled={addressLocked}
          placeholder="Ulica i broj / Street and number"
          required
          className="w-full border border-input rounded-lg px-3 py-2 text-sm bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-70 disabled:cursor-not-allowed"
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-sm font-medium text-muted-foreground mb-1">
            {t("register.city")} <span className="text-destructive">*</span>
          </label>
          <input
            type="text"
            value={city}
            onChange={e => setCity(e.target.value)}
            readOnly={addressLocked} disabled={addressLocked}
            placeholder="Grad / City"
            required
            className="w-full border border-input rounded-lg px-3 py-2 text-sm bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-70 disabled:cursor-not-allowed"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-muted-foreground mb-1">
            {t("register.postalCode")} <span className="text-destructive">*</span>
          </label>
          <input
            type="text"
            value={postalCode}
            onChange={e => setPostalCode(e.target.value)}
            readOnly={addressLocked} disabled={addressLocked}
            placeholder="Poštanski broj / ZIP"
            required
            className="w-full border border-input rounded-lg px-3 py-2 text-sm bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-70 disabled:cursor-not-allowed"
          />
        </div>
      </div>
      <div className="relative" ref={countryRef}>
        <label className="block text-sm font-medium text-muted-foreground mb-1">
          {t("register.country")} <span className="text-destructive">*</span>
        </label>
        <div
          className={`w-full border border-input rounded-lg px-3 py-2 text-sm flex justify-between items-center bg-background text-foreground ${addressLocked ? "opacity-70 cursor-not-allowed" : "cursor-pointer"}`}
          onClick={() => { if (!addressLocked) setCountryOpen(!countryOpen); }}
        >
          <span>{countryName}</span>
          {addressLocked ? <Lock className="h-3.5 w-3.5 text-muted-foreground" /> : <span className="text-muted-foreground">▼</span>}
        </div>
        {countryOpen && !addressLocked && (
          <div className="absolute z-50 w-full bg-popover border border-border rounded-lg shadow-xl mt-1">
            <div className="p-2 border-b border-border sticky top-0 bg-popover">
              <input
                type="text"
                value={countrySearch}
                onChange={e => setCountrySearch(e.target.value)}
                placeholder={t("register.searchCountry")}
                className="w-full border border-input rounded px-2 py-1 text-sm bg-background text-foreground focus:outline-none"
                autoFocus
                onClick={e => e.stopPropagation()}
              />
            </div>
            <div className="max-h-48 overflow-y-auto">
              {[
                ...COUNTRIES.filter(c => c.code !== 'OTHER').sort((a, b) => a.name.localeCompare(b.name)),
                COUNTRIES.find(c => c.code === 'OTHER')!,
              ].filter(Boolean).filter(c =>
                c.name.toLowerCase().includes(countrySearch.toLowerCase()) ||
                c.code.toLowerCase().includes(countrySearch.toLowerCase())
              ).map(c => (

                <div
                  key={c.code}
                  className={`px-3 py-2 text-sm cursor-pointer hover:bg-accent hover:text-accent-foreground ${countryCode === c.code ? 'bg-accent/50 font-medium' : ''}`}
                  onClick={() => {
                    setCountryCode(c.code);
                    setCountryName(c.name);
                    setCountryOpen(false);
                    setCountrySearch('');
                  }}
                >
                  {c.name}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );

  const eventName = tr(event.translations as Record<string, any> | null, lang, "name", event.name);
  const bannerUrl = event.branding_banner_url;
  const mobileBannerUrl = event.branding_banner_mobile_url;
  const locationParts = [event.venue_name, event.location_address, event.location_city].filter(Boolean);
  const dateLocale = lang === "hr" ? hrLocale : undefined;
  const dateFmt = lang === "hr" ? "d. MMMM yyyy." : "MMMM d, yyyy";
  const timeFmt = "HH:mm";
  const startDate = event.start_date ? new Date(event.start_date) : null;
  const endDate = event.end_date ? new Date(event.end_date) : null;

  return (
    <EventBrandingProvider event={event}>
    <div className="min-h-screen bg-background text-foreground">
      <ConvwayoHeader showBackToEvents />

      {/* HERO — clean banner only */}
      {(bannerUrl || mobileBannerUrl) ? (
        <section className="w-full overflow-hidden">
          <picture>
            {mobileBannerUrl && <source media="(max-width: 767px)" srcSet={mobileBannerUrl} />}
            {bannerUrl ? (
              <img src={bannerUrl} alt={`${eventName} banner`} className="block w-full h-auto object-contain" />
            ) : (
              <img src={mobileBannerUrl} alt={`${eventName} banner`} className="block w-full h-auto object-contain md:hidden" />
            )}
          </picture>
        </section>
      ) : null}
      {/* EVENT TITLE + INFO BAR */}
      <section className="bg-card border-b border-border">
        <div className="container mx-auto px-4 py-6 md:py-8">
          <div className="mx-auto max-w-4xl space-y-4">
            {event.branding_logo_url && (
              <img
                src={event.branding_logo_url}
                alt={`${eventName} logo`}
                 style={event.branding_logo_height != null ? { height: `${event.branding_logo_height}px` } : undefined}
                 className={`${event.branding_logo_height == null ? "h-14 " : ""}w-auto max-w-[240px] object-contain rounded-lg border border-border bg-card p-2 mb-3`}
              />
            )}
            <h1 className="text-2xl font-bold tracking-tight text-foreground md:text-4xl">
              {eventName}
            </h1>
            <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-foreground">
              {startDate && (
                <div className="flex items-center gap-2">
                  <CalendarDays className="h-4 w-4 text-primary" />
                  <span>
                    {format(startDate, dateFmt, { locale: dateLocale })}
                    {` | ${format(startDate, timeFmt, { locale: dateLocale })}`}
                    {endDate && ` – ${format(endDate, dateFmt, { locale: dateLocale })}`}
                  </span>
                </div>
              )}
              {locationParts.length > 0 && (
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-primary" />
                  <span>{locationParts.join(", ")}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="container mx-auto px-4 py-8 md:py-12">
        <div className="mx-auto max-w-2xl">
          {/* Guest / Logged-in banner */}
          {!authLoading && !user && (
            <div className="mb-6 rounded-lg border border-border bg-card p-4 flex items-center justify-between">
              <div>
                <p className="text-sm text-foreground font-medium">{t("register.haveAccount")} <span className="text-muted-foreground font-normal">{t("register.loginPrefill")}</span></p>
                <p className="text-xs text-muted-foreground mt-0.5">{t("register.guestBelow")}</p>
              </div>
              <Button variant="outline" size="sm" asChild>
                <Link to={`/event/${slug}/auth?tab=login`}>
                  <LogIn className="mr-1.5 h-4 w-4" />
                  {t("nav.logIn")}
                </Link>
              </Button>
            </div>
          )}

          {!authLoading && user && (
            <div className="mb-6 rounded-lg border border-primary/20 bg-primary/5 p-4 flex items-center gap-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs font-bold">
                {(user.user_metadata?.first_name?.charAt(0) ?? user.email?.charAt(0) ?? "?").toUpperCase()}
              </div>
              <div>
                <p className="text-sm font-medium text-foreground">
                  {t("register.loggedInAs")} {user.user_metadata?.first_name || user.email?.split("@")[0]}
                </p>
                <p className="text-xs text-muted-foreground">{user.email}</p>
              </div>
            </div>
          )}

          <h2 className="mb-8 text-3xl font-bold text-foreground">{t("register.completeTitle")}</h2>

          {profileLoading ? (
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : (
            <>
              {/* ── Ticket Selection with Quantity ── */}
              <div className="mb-10">
                <h3 className="mb-4 text-lg font-semibold text-foreground">{t("register.selectTickets")}</h3>
                {ownedTickets.length > 0 && (
                  <div className="mb-4 rounded-lg border border-primary/30 bg-primary/5 p-3 text-sm text-foreground">
                    {lang === "hr" ? "Već imate: " : "You already have: "}
                    {[...new Set(ownedTickets.map(o => o.tier_name))].join(", ")}.{" "}
                    {lang === "hr" ? "Možete dokupiti dodatne ulaznice." : "You can purchase additional tickets."}{" "}
                    <Link to={`/event/${slug}/dashboard`} className="font-medium text-primary underline">
                      {lang === "hr" ? "Moje ulaznice" : "My tickets"}
                    </Link>
                  </div>
                )}
                <div className="space-y-3">
                  {tiers.map((tier) => {
                    const qty = ticketQuantities[tier.id] ?? 0;
                    const tierName = tr(tier.translations as Record<string, any> | null, lang, "name", tier.name);
                    const tierDesc = tr(tier.translations as Record<string, any> | null, lang, "description", tier.description);
                    const requiredTier = tiers.find(candidate => candidate.id === tier.requires_tier_id);
                    const requiredName = requiredTier ? tr(requiredTier.translations as Record<string, any> | null, lang, "name", requiredTier.name) : "";
                    const ownedOptions = ownedTickets.filter(o => o.ticket_tier_id === tier.requires_tier_id);
                    const missingRequired = !!tier.requires_tier_id && (ticketQuantities[tier.requires_tier_id] ?? 0) === 0 && ownedOptions.length === 0;
                    const requiredOptions = attendees.filter(row => row.tierId === tier.requires_tier_id);
                    const disabledReason = lang === "hr" ? `Najprije odaberite: ${requiredName}` : `First select: ${requiredName}`;
                    return (
                      <div
                        key={tier.id}
                        className={`flex flex-wrap items-center justify-between gap-3 rounded-lg border-2 p-4 transition-colors ${
                          qty > 0 ? "border-primary bg-primary/5" : "border-border bg-card"
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <p className="font-medium text-foreground">{tierName}</p>
                          {tierDesc && (
                            <p className="text-sm text-muted-foreground">{tierDesc}</p>
                          )}
                          <p className="mt-1 text-sm font-semibold text-primary">
                            {tier.price > 0 ? `€${Number(tier.price).toFixed(2)}` : t("event.freeLabel")}
                          </p>
                           {requiredTier && (
                             <p className="mt-1 text-xs text-muted-foreground">
                               {lang === "hr" ? "Dostupno uz kupnju: " : "Available with purchase: "}{requiredName}
                             </p>
                           )}
                           {tier.sales_end && tier.show_sales_end === true && (
                             <p className="mt-1 text-xs text-muted-foreground">
                               {lang === "hr" ? "Do " : "Until "}{new Date(tier.sales_end).toLocaleDateString(lang === "hr" ? "hr-HR" : "en-GB", { day: "numeric", month: "short", year: "numeric" })}
                             </p>
                           )}
                           {requiredTier && (requiredOptions.length > 0 || ownedOptions.length > 0) && (qty > 0 || ownedOptions.length > 0) && (
                             <div className="mt-2">
                               <Label htmlFor={`required-${tier.id}`} className="text-xs text-muted-foreground">
                                 {lang === "hr" ? "Za sudionika" : "For attendee"}
                               </Label>
                               <select id={`required-${tier.id}`}
                                 value={ownedSelections[tier.id] ? `o:${ownedSelections[tier.id]}` : requiredOptions.length > 0 ? `c:${requiredAttendeeSelections[tier.id] ?? 0}` : `o:${ownedOptions[0]?.attendee_id}`}
                                 onChange={e => {
                                   const v = e.target.value;
                                   if (v.startsWith("o:")) {
                                     setOwnedSelections(prev => ({ ...prev, [tier.id]: v.slice(2) }));
                                   } else {
                                     setOwnedSelections(prev => { const n = { ...prev }; delete n[tier.id]; return n; });
                                     setRequiredAttendeeSelections(prev => ({ ...prev, [tier.id]: Number(v.slice(2)) }));
                                   }
                                 }}
                                 className="mt-1 block max-w-full rounded border border-input bg-background px-2 py-1 text-sm text-foreground">
                                 {requiredOptions.map((row, index) => <option key={`c${index}`} value={`c:${index}`}>
                                   {`${requiredName} #${index + 1}${row.firstName || row.lastName ? ` — ${row.firstName} ${row.lastName}` : ""}`}
                                 </option>)}
                                 {ownedOptions.map(o => <option key={`o${o.attendee_id}`} value={`o:${o.attendee_id}`}>
                                   {`${o.tier_name} — ${o.first_name} ${o.last_name} (${lang === "hr" ? "već kupljeno" : "already purchased"})`}
                                 </option>)}
                               </select>
                             </div>
                           )}
                          {tier.is_sold_out ? (
                            <p className="text-xs font-semibold text-destructive">Sold out</p>
                          ) : tier.remaining !== null && tier.remaining !== undefined && tier.remaining > 0 ? (
                            <p className="text-xs text-muted-foreground">{tier.remaining} {t("event.spotsLeft").toLowerCase()}</p>
                          ) : null}
                        </div>
                        <div className="flex items-center gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => setTierQty(tier.id, -1)}
                            disabled={qty === 0}
                          >
                            <Minus className="h-3 w-3" />
                          </Button>
                          <span className="w-8 text-center font-medium text-foreground">{qty}</span>
                          <span title={missingRequired ? disabledReason : undefined}>
                          <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => setTierQty(tier.id, 1)}
                            disabled={missingRequired || tier.is_sold_out || (tier.remaining !== null && tier.remaining !== undefined && qty >= tier.remaining)}
                            aria-label={missingRequired ? disabledReason : (lang === "hr" ? `Dodaj ${tierName}` : `Add ${tierName}`)}
                          >
                            <Plus className="h-3 w-3" />
                          </Button>
                          </span>
                        </div>
                      </div>
                    );
                  })}
                  {tiers.length === 0 && (
                    <p className="text-muted-foreground">{t("register.noTickets")}</p>
                  )}
                </div>
              </div>

              {/* ── Accommodation (optional, only when the event offers it) ── */}
              {accOffered && (
                <div className="mb-10">
                  <h3 className="mb-4 text-lg font-semibold text-foreground">{lang === "hr" ? "Smještaj" : "Accommodation"}</h3>
                  {totalTickets === 0 ? (
                    <div className="rounded-lg border border-border bg-card p-4">
                      <div className="space-y-2">
                        {accOffer.map(h => (
                          <div key={h.id} className="rounded-md border border-border px-3 py-2 text-sm opacity-60">
                            <span className="text-muted-foreground">{h.name}</span>
                            <span className="block text-xs text-muted-foreground">
                              {lang === "hr" ? "od" : "from"} {Math.min(...h.rates.map(r => r.price_per_night)).toFixed(2)} {currency} {lang === "hr" ? "po sobi / noć" : "per room / night"}
                              {" · "}{lang === "hr" ? "Minimalni boravak" : "Minimum stay"}: {nightsLabel(h.min_nights, accLang)}
                              {h.booking_deadline ? ` · ${lang === "hr" ? "Rok za rezervaciju" : "Booking deadline"}: ${formatAccDate(h.booking_deadline)}` : ""}
                            </span>
                          </div>
                        ))}
                      </div>
                      <p className="mt-3 text-xs text-muted-foreground">
                        {lang === "hr" ? "Najprije odaberite kotizaciju" : "Please select a ticket first"}
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {attendees.map((att, idx) => accEligible(idx) && (
                        <div key={idx} className="rounded-lg border border-border bg-card p-4">
                          <p className="mb-3 text-sm font-medium text-primary break-words">
                            {t("register.ticket")} #{idx + 1} — {tr((tiers.find(t2 => t2.id === att.tierId)?.translations ?? null) as Record<string, any> | null, lang, "name", att.tierName)}
                            {(att.firstName || att.lastName) ? ` (${`${att.firstName} ${att.lastName}`.trim()})` : ""}
                          </p>
                          <AccommodationPicker
                            idPrefix={`acc-${idx}`}
                            offer={accOffer}
                            value={att.accommodation}
                            onChange={(next) => setAttendeeAccommodation(idx, next)}
                            others={accOthers(idx)}
                            lang={accLang}
                            currency={currency}
                            roommateEnabled={regOptions.roommateNote}
                            roommateName={regOptions.roommateNote ? att.roommateName : undefined}
                            onRoommateChange={(name) => setAttendeeRoommate(idx, name)}
                          />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* ── Additional Services ── */}
              {services.length > 0 && (
                <div className="mb-10">
                  <h3 className="mb-4 text-lg font-semibold text-foreground">{t("register.additionalServices")}</h3>
                  {totalTickets === 0 ? (
                    <div className="rounded-lg border border-border bg-card p-4">
                      <div className="space-y-2">
                        {services.map(svc => (
                          <div key={svc.id} className={`flex items-center justify-between gap-3 rounded-md border border-border px-3 py-2 text-sm opacity-60${svc.is_sold_out ? " cursor-not-allowed" : ""}`}>
                            <span className="flex-1 text-muted-foreground">
                              {tr(svc.translations as Record<string, any> | null, lang, "name", svc.name)}
                              {!svc.is_sold_out && svc.remaining !== null && svc.remaining <= 5 && (
                                <span className="block text-xs text-muted-foreground">
                                  {lang === "hr" ? `Još ${svc.remaining} mjesta` : `${svc.remaining} spots left`}
                                </span>
                              )}
                            </span>
                            {svc.is_sold_out ? (
                              <span className="text-xs font-semibold text-destructive">{lang === "hr" ? "Rasprodano" : "Sold out"}</span>
                            ) : (
                              <span className="font-medium text-muted-foreground">€{Number(svc.price).toFixed(2)}</span>
                            )}
                          </div>
                        ))}
                      </div>
                      <p className="mt-3 text-xs text-muted-foreground">
                        {lang === "hr" ? "Najprije odaberite kotizaciju." : "Select a ticket first."}
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {attendees.map((att, idx) => (
                        <div key={idx} className="rounded-lg border border-border bg-card p-4">
                          <p className="mb-2 text-sm font-medium text-primary break-words">
                            {t("register.ticket")} #{idx + 1} — {tr((tiers.find(t2 => t2.id === att.tierId)?.translations ?? null) as Record<string, any> | null, lang, "name", att.tierName)}{Array.from(att.selectedServiceIds).map(sid => services.find(sv => sv.id === sid)).filter(Boolean).map(sv => ` + ${tr((sv!.translations ?? null) as Record<string, any> | null, lang, "name", sv!.name)}`).join("")}
                          </p>
                          <div className="space-y-2">
                            {services.map(svc => {
                              const checked = att.selectedServiceIds.has(svc.id);
                              const takenCount = attendees.filter(a => a.selectedServiceIds.has(svc.id)).length;
                              const capReached = svc.remaining !== null && takenCount >= svc.remaining;
                              const disabled = svc.is_sold_out || (!checked && capReached);
                              return (
                                <label
                                  key={svc.id}
                                  className={`flex items-center gap-3 rounded-md border px-3 py-2 text-sm transition-colors ${
                                    disabled ? "cursor-not-allowed opacity-60 border-border" : checked ? "cursor-pointer border-primary bg-primary/5" : "cursor-pointer border-border hover:border-muted-foreground/30"
                                  }`}
                                >
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    disabled={disabled}
                                    onChange={() => { if (!disabled || checked) toggleAttendeeService(idx, svc.id); }}
                                    className="h-4 w-4 rounded border-input text-primary accent-primary"
                                  />
                                  <span className="flex-1 text-foreground">
                                    {tr(svc.translations as Record<string, any> | null, lang, "name", svc.name)}
                                    {!svc.is_sold_out && svc.remaining !== null && svc.remaining <= 5 && (
                                      <span className="block text-xs text-muted-foreground">
                                        {lang === "hr" ? `Još ${svc.remaining} mjesta` : `${svc.remaining} spots left`}
                                      </span>
                                    )}
                                  </span>
                                  {svc.is_sold_out ? (
                                    <span className="text-xs font-semibold text-destructive">{lang === "hr" ? "Rasprodano" : "Sold out"}</span>
                                  ) : (
                                    <span className="font-medium text-primary">€{Number(svc.price).toFixed(2)}</span>
                                  )}
                                </label>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-8">
                {/* ── Registration Type ── */}
                <div>
                  <h3 className="mb-4 text-lg font-semibold text-foreground">{t("register.whoPaying")}</h3>
                  <RadioGroup
                    value={payerType}
                    onValueChange={(v) => setPayerType(v as PayerChoice)}
                    className={regOptions.sponsorPayer || regOptions.organizerPayerName ? "grid grid-cols-1 gap-4 sm:grid-cols-2" : "grid grid-cols-2 gap-4"}
                  >
                    <label
                      htmlFor="type-individual"
                      className={`flex cursor-pointer items-center gap-3 rounded-lg border-2 p-4 transition-colors ${
                        payerType === "individual"
                          ? "border-primary bg-primary/5"
                          : "border-border bg-card hover:border-muted-foreground/30"
                      }`}
                    >
                      <RadioGroupItem value="individual" id="type-individual" />
                      <div className="flex items-center gap-2">
                        <UserIcon className="h-4 w-4 text-muted-foreground" />
                        <span className="font-medium text-foreground">{t("register.individual")}</span>
                      </div>
                    </label>
                    <label
                      htmlFor="type-company"
                      className={`flex cursor-pointer items-center gap-3 rounded-lg border-2 p-4 transition-colors ${
                        payerType === "company"
                          ? "border-primary bg-primary/5"
                          : "border-border bg-card hover:border-muted-foreground/30"
                      }`}
                    >
                      <RadioGroupItem value="company" id="type-company" />
                      <div className="flex items-center gap-2">
                        <Building2 className="h-4 w-4 text-muted-foreground" />
                        <span className="font-medium text-foreground">{t("register.company")}</span>
                      </div>
                    </label>
                    {regOptions.sponsorPayer && (
                      <label
                        htmlFor="type-sponsor"
                        className={`flex cursor-pointer items-center gap-3 rounded-lg border-2 p-4 transition-colors ${
                          payerType === "sponsor"
                            ? "border-primary bg-primary/5"
                            : "border-border bg-card hover:border-muted-foreground/30"
                        }`}
                      >
                        <RadioGroupItem value="sponsor" id="type-sponsor" />
                        <div className="flex items-center gap-2">
                          <HandCoins className="h-4 w-4 text-muted-foreground" />
                          <span className="font-medium text-foreground">{lang === "hr" ? "Sponzor" : "Sponsor"}</span>
                        </div>
                      </label>
                    )}
                    {regOptions.organizerPayerName && (
                      <label
                        htmlFor="type-organizer"
                        className={`flex cursor-pointer items-center gap-3 rounded-lg border-2 p-4 transition-colors ${
                          payerType === "organizer"
                            ? "border-primary bg-primary/5"
                            : "border-border bg-card hover:border-muted-foreground/30"
                        }`}
                      >
                        <RadioGroupItem value="organizer" id="type-organizer" />
                        <div className="flex min-w-0 items-center gap-2">
                          <Landmark className="h-4 w-4 shrink-0 text-muted-foreground" />
                          <span className="font-medium text-foreground break-words">
                            {lang === "hr" ? `${regOptions.organizerPayerName} pokriva kotizaciju` : `${regOptions.organizerPayerName} covers the fee`}
                          </span>
                        </div>
                      </label>
                    )}
                  </RadioGroup>
                </div>

                {/* ── Per-Ticket Attendee Details ── */}
                {totalTickets > 0 && (
                  <div>
                    <h3 className="mb-4 text-lg font-semibold text-foreground">
                      {t("register.attendeeDetails")}
                      {totalTickets > 1 && (
                        <span className="ml-2 text-sm font-normal text-muted-foreground">
                          ({totalTickets} {t("register.tickets")})
                        </span>
                      )}
                    </h3>
                    <div className="space-y-4">
                      {attendees.map((att, idx) => (
                        <div key={idx} className="rounded-lg border border-border bg-card p-4">
                          <p className="mb-3 text-sm font-medium text-primary break-words">
                            {t("register.ticket")} #{idx + 1} — {tr((tiers.find(t2 => t2.id === att.tierId)?.translations ?? null) as Record<string, any> | null, lang, "name", att.tierName)}{Array.from(att.selectedServiceIds).map(sid => services.find(sv => sv.id === sid)).filter(Boolean).map(sv => ` + ${tr((sv!.translations ?? null) as Record<string, any> | null, lang, "name", sv!.name)}`).join("")}
                          </p>
                          {(() => {
                            const requiredTier = tiers.find(tier => tier.id === tiers.find(t => t.id === att.tierId)?.requires_tier_id);
                            if (!requiredTier) return null;
                            const requiredRows = attendees.filter(row => row.tierId === requiredTier.id);
                            const ownedRows = ownedTickets.filter(o => o.ticket_tier_id === requiredTier.id);
                            return (
                              <div className="mb-3">
                                <Label htmlFor={`attendee-required-${idx}`} className="text-xs">
                                  {lang === "hr" ? "Sudionik obavezne ulaznice" : "Required ticket attendee"}
                                </Label>
                                <select id={`attendee-required-${idx}`}
                                  value={att.requiredOwnedAttendeeId ? `o:${att.requiredOwnedAttendeeId}` : att.requiredAttendeeIndex !== undefined ? `c:${att.requiredAttendeeIndex}` : ""}
                                  onChange={e => selectRequiredAttendee(idx, e.target.value)}
                                  className="mt-1 block w-full rounded border border-input bg-background px-3 py-2 text-sm text-foreground">
                                  {requiredRows.map((row, requiredIndex) => (
                                    <option key={`c${requiredIndex}`} value={`c:${requiredIndex}`}>
                                      {`${requiredTier.name} #${requiredIndex + 1}${row.firstName || row.lastName ? ` — ${row.firstName} ${row.lastName}` : ""}`}
                                    </option>
                                  ))}
                                  {ownedRows.map(o => (
                                    <option key={`o${o.attendee_id}`} value={`o:${o.attendee_id}`}>
                                      {`${o.tier_name} — ${o.first_name} ${o.last_name} (${lang === "hr" ? "već kupljeno" : "already purchased"})`}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            );
                          })()}
                          <div className="grid gap-3 sm:grid-cols-3">
                            <div>
                              <Label className="text-xs">{t("register.firstName")} *</Label>
                              <Input
                                value={att.firstName}
                                  disabled={!!tiers.find(tier => tier.id === att.tierId)?.requires_tier_id}
                                onChange={(e) => updateAttendee(idx, 'firstName', e.target.value)}
                                placeholder="First name"
                              />
                            </div>
                            <div>
                              <Label className="text-xs">{t("register.lastName")} *</Label>
                              <Input
                                value={att.lastName}
                                  disabled={!!tiers.find(tier => tier.id === att.tierId)?.requires_tier_id}
                                onChange={(e) => updateAttendee(idx, 'lastName', e.target.value)}
                                placeholder="Last name"
                              />
                            </div>
                            <div>
                              <Label className="text-xs">{t("register.email")} *</Label>
                              <Input
                                type="email"
                                value={att.email}
                                  disabled={!!tiers.find(tier => tier.id === att.tierId)?.requires_tier_id}
                                onChange={(e) => updateAttendee(idx, 'email', e.target.value)}
                                placeholder="email@example.com"
                              />
                            </div>
                          </div>
                          {extraSourceIndex(idx) === idx && extraFieldsFor(idx).length > 0 && (
                            <div className="mt-3 grid gap-3 sm:grid-cols-2">
                              {extraFieldsFor(idx).map(f => (
                                <AttendeeExtraFieldInput
                                  key={f.key}
                                  id={`att-${idx}-${f.key}`}
                                  field={f}
                                  value={att.extra?.[f.key] ?? ""}
                                  onChange={(v) => updateAttendeeExtra(idx, f.key, v)}
                                  lang={lang === "en" ? "en" : "hr"}
                                  error={extraFieldErrors[`${idx}:${f.key}`]}
                                  labelClassName="text-xs"
                                  eventId={event.id}
                                  onUploadingChange={trackUpload}
                                />
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>

                    {/* Shared contact phone */}
                    <div className="mt-4 grid gap-4 md:grid-cols-2">
                      <div>
                        <Label>{t("register.contactPhone")}</Label>
                        <Input
                          value={contactPhone}
                          onChange={(e) => setContactPhone(e.target.value)}
                          placeholder="+385..."
                        />
                      </div>
                      <div>
                        <Label htmlFor="notification_cc_email">{t("register.notificationCcEmail")}</Label>
                        <Input
                          id="notification_cc_email"
                          type="email"
                          value={notificationCcEmail}
                          onChange={(e) => {
                            setNotificationCcEmail(e.target.value);
                            if (notificationCcEmailError) setNotificationCcEmailError(false);
                          }}
                          onBlur={() => {
                            const v = notificationCcEmail.trim();
                            setNotificationCcEmail(v);
                            setNotificationCcEmailError(!!v && !CC_EMAIL_RE.test(v));
                          }}
                          placeholder={t("register.optional")}
                          aria-invalid={notificationCcEmailError}
                        />
                        {notificationCcEmailError ? (
                          <p className="mt-1 text-xs text-destructive">{t("register.notificationCcEmailError")}</p>
                        ) : (
                          <p className="mt-1 text-xs text-muted-foreground">{t("register.notificationCcEmailHelp")}</p>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* ── Billing Information ── */}
                <div>
                  <h3 className="mb-4 text-lg font-semibold text-foreground">{t("register.billingInfo")}</h3>

                  {isThirdPartyPayer ? (
                    <div className="space-y-3">
                      {payerType === "sponsor" && (
                        <div>
                          <Label htmlFor="sponsor_name">{lang === "hr" ? "Naziv sponzora" : "Sponsor name"} *</Label>
                          <Input id="sponsor_name" value={sponsorName} maxLength={200} onChange={(e) => setSponsorName(e.target.value)} />
                        </div>
                      )}
                      <p className="text-sm text-muted-foreground">
                        {payerType === "organizer"
                          ? (lang === "hr"
                              ? `Kotizaciju pokriva ${regOptions.organizerPayerName}. Sada ne plaćate ništa — tehnički organizator će potvrditi vašu prijavu.`
                              : `The fee is covered by ${regOptions.organizerPayerName}. You pay nothing now — the technical organizer will confirm your registration.`)
                          : (lang === "hr"
                              ? "Sada ne plaćate ništa — tehnički organizator će potvrditi vašu prijavu sa sponzorom."
                              : "You pay nothing now — the technical organizer will confirm your registration with the sponsor.")}
                      </p>
                    </div>
                  ) : (
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <Label htmlFor="payer_name">{t("register.payerName")} *</Label>
                      <Input id="payer_name" value={payerName} onChange={(e) => setPayerName(e.target.value)} />
                    </div>

                    {payerType === "individual" && !isFreeAfterDiscount && (
                      <div className="sm:col-span-2 mt-2">
                        <Label className="mb-3 block">{t("register.paymentMethod")} *</Label>
                        <RadioGroup
                          value={individualPaymentMethod}
                          onValueChange={(v) => setIndividualPaymentMethod(v as "stripe" | "invoice")}
                          className="grid grid-cols-2 gap-4"
                        >
                          <label
                            htmlFor="ind-pay-stripe"
                            className={`flex cursor-pointer items-center gap-3 rounded-lg border-2 p-4 transition-colors ${
                              individualPaymentMethod === "stripe"
                                ? "border-primary bg-primary/5"
                                : "border-border bg-card hover:border-muted-foreground/30"
                            }`}
                          >
                            <RadioGroupItem value="stripe" id="ind-pay-stripe" />
                            <div className="flex items-center gap-2">
                              <CreditCard className="h-4 w-4 text-muted-foreground" />
                              <div>
                                <span className="font-medium text-foreground">{t("register.cardPayment")}</span>
                                <p className="text-xs text-muted-foreground">{t("register.cardPaymentDesc")}</p>
                              </div>
                            </div>
                          </label>
                          <label
                            htmlFor="ind-pay-invoice"
                            className={`flex cursor-pointer items-center gap-3 rounded-lg border-2 p-4 transition-colors ${
                              individualPaymentMethod === "invoice"
                                ? "border-primary bg-primary/5"
                                : "border-border bg-card hover:border-muted-foreground/30"
                            }`}
                          >
                            <RadioGroupItem value="invoice" id="ind-pay-invoice" />
                            <div className="flex items-center gap-2">
                              <Building2 className="h-4 w-4 text-muted-foreground" />
                              <div>
                                <span className="font-medium text-foreground">{t("register.bankTransfer")}</span>
                                <p className="text-xs text-muted-foreground">{t("register.bankTransferDesc")}</p>
                              </div>
                            </div>
                          </label>
                        </RadioGroup>
                      </div>
                    )}

                    {payerType === "individual" && individualPaymentMethod === "invoice" && (
                      <div className="sm:col-span-2">
                        <Label htmlFor="ind_billing_email">{t("register.billingEmail")}</Label>
                        <Input
                          id="ind_billing_email"
                          type="email"
                          value={individualBillingEmail}
                          onChange={(e) => setIndividualBillingEmail(e.target.value)}
                          placeholder="email@example.com"
                        />
                      </div>
                    )}

                    {payerType === "individual" && addressFieldsBlock}

                    {payerType === "company" && (
                      <>
                        <div className="sm:col-span-2">
                          <Label htmlFor="payer_oib">
                            {countryCode === 'HR' ? 'OIB' : 'VAT ID'}{(countryCode === 'HR' || EU_COUNTRIES.includes(countryCode)) ? ' *' : ''}
                          </Label>
                          <Input
                            id="payer_oib"
                            value={companyOib}
                            onChange={(e) => {
                              const raw = e.target.value;
                              if (raw.length > 20) {
                                setCompanyOib(raw.slice(0, 20));
                                setCompanyOibError(true);
                              } else {
                                setCompanyOib(raw);
                                if (companyOibError) setCompanyOibError(false);
                              }
                            }}
                            placeholder={countryCode === 'HR' ? "e.g. 12345678901" : "e.g. DE123456789"}
                          />
                          {oibLookupLoading && (
                            <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground"><Loader2 className="h-3 w-3 animate-spin" /></p>
                          )}
                          {!oibLookupLoading && countryCode === "HR" && /^\d{11}$/.test(companyOib.trim()) && !isValidHrOib(companyOib.trim()) && (
                            <p className="mt-1 text-xs text-muted-foreground">{lang === "hr" ? "Provjerite OIB — kontrolna znamenka ne odgovara." : "Please check the OIB — the check digit does not match."}</p>
                          )}
                          {addressLocked && (
                            <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground"><Lock className="h-3 w-3" />{t("register.companyLockedNote")}</p>
                          )}
                          {companyOibError && (
                            <p className="mt-1 text-xs text-destructive">{t("register.oibTooLong")}</p>
                          )}
                        </div>

                                                <div className="sm:col-span-2">
                          <Label htmlFor="company_name">{t("register.companyName")} *</Label>
                          <Input
                            id="company_name"
                            value={companyName}
                            onChange={(e) => setCompanyName(e.target.value)}
                            readOnly={addressLocked}
                            disabled={addressLocked}
                            placeholder="Your company legal name"
                          />
                        </div>
{addressFieldsBlock}

                        <div>
                          <Label htmlFor="billing_email">{t("register.billingEmail")} *</Label>
                          <Input
                            id="billing_email"
                            type="email"
                            value={billingEmail}
                            onChange={(e) => setBillingEmail(e.target.value)}
                            placeholder="invoices@company.com"
                          />
                        </div>
                        <div>
                          <Label htmlFor="po_number">{t("register.poNumber")}</Label>
                          <Input
                            id="po_number"
                            value={poNumber}
                            onChange={(e) => setPoNumber(e.target.value)}
                            placeholder={t("register.optional")}
                          />
                        </div>

                        {/* Company Payment Method */}
                        {!isFreeAfterDiscount && (
                        <div className="sm:col-span-2 mt-2">
                          <Label className="mb-3 block">{t("register.paymentMethod")} *</Label>
                          <RadioGroup
                            value={companyPaymentMethod}
                            onValueChange={(v) => setCompanyPaymentMethod(v as "stripe" | "invoice")}
                            className="grid grid-cols-2 gap-4"
                          >
                            <label
                              htmlFor="pay-stripe"
                              className={`flex cursor-pointer items-center gap-3 rounded-lg border-2 p-4 transition-colors ${
                                companyPaymentMethod === "stripe"
                                  ? "border-primary bg-primary/5"
                                  : "border-border bg-card hover:border-muted-foreground/30"
                              }`}
                            >
                              <RadioGroupItem value="stripe" id="pay-stripe" />
                              <div className="flex items-center gap-2">
                                <CreditCard className="h-4 w-4 text-muted-foreground" />
                                <div>
                                  <span className="font-medium text-foreground">{t("register.cardPayment")}</span>
                                  <p className="text-xs text-muted-foreground">{t("register.cardPaymentDesc")}</p>
                                </div>
                              </div>
                            </label>
                            <label
                              htmlFor="pay-invoice"
                              className={`flex cursor-pointer items-center gap-3 rounded-lg border-2 p-4 transition-colors ${
                                companyPaymentMethod === "invoice"
                                  ? "border-primary bg-primary/5"
                                  : "border-border bg-card hover:border-muted-foreground/30"
                              }`}
                            >
                              <RadioGroupItem value="invoice" id="pay-invoice" />
                              <div className="flex items-center gap-2">
                                <Building2 className="h-4 w-4 text-muted-foreground" />
                                <div>
                                  <span className="font-medium text-foreground">{t("register.bankTransfer")}</span>
                                  <p className="text-xs text-muted-foreground">{t("register.bankTransferDesc")}</p>
                                </div>
                              </div>
                            </label>
                          </RadioGroup>
                        </div>
                        )}
                      </>
                    )}
                  </div>
                  )}
                </div>

                {/* ── Separate accommodation payer (opt-in, only with a selected room) ── */}
                {accPayerOffered && (
                  <AccommodationPayerFields value={accPayer} onChange={setAccPayer} lang={accLang} />
                )}

                {/* ── Order Summary ── */}
                {totalTickets > 0 && (
                  <div className="rounded-lg border border-border bg-secondary/50 p-5 space-y-2">
                    {tiers
                      .filter(t => (ticketQuantities[t.id] ?? 0) > 0)
                      .map(tier => {
                        const qty = ticketQuantities[tier.id] ?? 0;
                        const subtotal = (tier.price ?? 0) * qty;
                        return (
                          <div key={tier.id} className="flex items-center justify-between">
                            <div>
                              <p className="font-semibold text-foreground">
                                {tier.name} × {qty}
                              </p>
                            </div>
                            <p className="text-lg font-bold text-primary">
                              {subtotal > 0 ? `${subtotal.toFixed(2)} ${currency}` : "Free"}
                            </p>
                          </div>
                        );
                      })}
                    {servicesTotal > 0 && (
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">{t("register.additionalServices")}</span>
                        <span className="font-medium text-foreground">{servicesTotal.toFixed(2)} {currency}</span>
                      </div>
                    )}
                    {accResolved.map((r, idx) => r && (
                      <div key={`acc-${idx}`} className="flex items-start justify-between gap-3 text-sm">
                        <span className="text-muted-foreground break-words">
                          {selectionSummary(r, accSelections[idx]!, accLang)}
                          {attendees[idx]?.firstName || attendees[idx]?.lastName ? ` — ${`${attendees[idx].firstName} ${attendees[idx].lastName}`.trim()}` : ""}
                        </span>
                        <span className="shrink-0 font-medium text-foreground">{r.total.toFixed(2)} {currency}</span>
                      </div>
                    ))}

                    {/* ── Discount code ── */}
                    <div className="border-t border-border pt-3">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <Input
                              value={discountCodeInput}
                              onChange={(e) => {
                                setDiscountCodeInput(e.target.value);
                                if (discountCheckStatus !== "idle") {
                                  setDiscountCheckStatus("idle");
                                  setDiscountPreview(null);
                                  setDiscountReason(null);
                                }
                              }}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  e.preventDefault();
                                  applyDiscountCode();
                                }
                              }}
                              placeholder={lang === "hr" ? "Kod za popust" : "Discount code"}
                              className="h-9 text-sm"
                            />
                            <Button
                              type="button"
                              size="sm"
                              variant="secondary"
                              disabled={!discountCodeInput.trim() || discountCheckStatus === "checking"}
                              onClick={applyDiscountCode}
                            >
                              {discountCheckStatus === "checking" ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                lang === "hr" ? "Primijeni" : "Apply"
                              )}
                            </Button>
                          </div>
                          {discountCheckStatus === "valid" && (
                            <p className="flex items-center gap-1 text-xs text-green-600">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              {lang === "hr" ? "Kod primijenjen" : "Code applied"}
                            </p>
                          )}
                          {discountCheckStatus === "invalid" && (
                            <p className="text-xs text-destructive">{discountServerError || mapDiscountReason(discountReason, lang)}</p>
                          )}
                        </div>
                    </div>

                    {totalDiscount > 0 && (
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-green-600">{lang === "hr" ? "Popust" : "Discount"}</span>
                        <span className="font-medium text-green-600">-{totalDiscount.toFixed(2)} {currency}</span>
                      </div>
                    )}
                    {accSeparate && (
                      <p className="text-xs text-muted-foreground">
                        {lang === "hr"
                          ? `Smještaj (${(accommodationTotal - accDiscount).toFixed(2)} ${currency}${accDiscount > 0 ? ", nakon popusta" : ""}) plaća drugi platitelj i nije uključen u ukupni iznos; za njega slijedi zasebna ponuda.`
                          : `Accommodation (${(accommodationTotal - accDiscount).toFixed(2)} ${currency}${accDiscount > 0 ? ", after discount" : ""}) is paid by another payer and is not included in the total; a separate quote will follow.`}
                      </p>
                    )}

                    <div className="border-t border-border pt-2 flex items-center justify-between">
                      <span className="font-semibold text-foreground">{t("register.total")}</span>
                      <span className="text-2xl font-bold text-primary">{(grandTotal - totalDiscount).toFixed(2)} {currency}</span>
                    </div>
                  </div>
                )}

                {/* Terms & Conditions */}
                <div className="space-y-1">
                  <label className="flex items-start gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={termsAccepted}
                      onChange={(e) => {
                        setTermsAccepted(e.target.checked);
                        if (e.target.checked) setTermsError(false);
                      }}
                      className="mt-1 h-4 w-4 rounded border-input text-primary accent-primary"
                    />
                    <span className="text-sm text-muted-foreground">
                      {t("register.termsAgree")}{" "}
                      <a
                        href={event.terms_url || "/terms"}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary underline hover:text-primary/80"
                      >
                        {t("register.termsPurchase")}
                      </a>{" "}
                      {t("register.termsAndCancellation")}
                    </span>
                  </label>
                  {termsError && !termsAccepted && (
                    <p className="text-xs text-destructive ml-7">{t("register.termsError")}</p>
                  )}
                </div>

                {/* GDPR consent */}
                <div className="space-y-1 mt-3">
                  <label className="flex items-start gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={gdprConsentAccepted}
                      onChange={(e) => {
                        setGdprConsentAccepted(e.target.checked);
                        if (e.target.checked) setGdprConsentError(false);
                      }}
                      className="mt-1 h-4 w-4 rounded border-input text-primary accent-primary"
                    />
                    <span className="text-sm text-muted-foreground">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setGdprModalOpen(true);
                        }}
                        className="text-left underline decoration-dotted underline-offset-2 hover:text-foreground"
                      >
                        {t("register.gdprConsentShort")}
                      </button>
                    </span>
                  </label>
                  {gdprConsentError && !gdprConsentAccepted && (
                    <p className="text-xs text-destructive ml-7">{t("register.gdprConsentError")}</p>
                  )}
                </div>

                <Dialog open={gdprModalOpen} onOpenChange={setGdprModalOpen}>
                  <DialogContent className="max-w-lg max-h-[80vh] overflow-y-auto">
                    <DialogHeader>
                      <DialogTitle>{t("register.gdprModalTitle")}</DialogTitle>
                    </DialogHeader>
                    <p className="text-sm text-muted-foreground whitespace-pre-line">
                      {t("register.gdprConsentIntro")}{" "}
                      {t("register.gdprConsentWithdraw")}{" "}
                      <a href={`mailto:${referentEmail}`} className="text-primary underline hover:text-primary/80">
                        {referentEmail}
                      </a>
                    </p>
                  </DialogContent>
                </Dialog>


                <Button type="submit" size="lg" className="w-full text-lg" disabled={submitting || uploadingCount > 0 || totalTickets === 0 || !termsAccepted || !gdprConsentAccepted}>
                  {submitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                  {submitting
                    ? t("register.processing")
                    : isThirdPartyPayer
                    ? (lang === "hr" ? "Pošalji prijavu" : "Submit registration")
                    : isFreeAfterDiscount
                    ? (lang === "hr" ? "Registriraj se" : "Register")
                    : ((payerType === "company" && companyPaymentMethod === "invoice") ||
                       (payerType === "individual" && individualPaymentMethod === "invoice"))
                      ? `${t("register.requestInvoice")} — ${(grandTotal - totalDiscount).toFixed(2)} ${currency}`
                      : `${t("register.registerAndPay")} — ${(grandTotal - totalDiscount).toFixed(2)} ${currency}`}
                </Button>
              </form>
            </>
          )}
        </div>
      </section>
    </div>
    </EventBrandingProvider>
  );
}
