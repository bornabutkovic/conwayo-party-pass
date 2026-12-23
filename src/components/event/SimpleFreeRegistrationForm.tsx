import { useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "@/hooks/use-toast";
import { useLanguage } from "@/hooks/useLanguage";
import { ConvwayoHeader } from "@/components/ConvwayoHeader";
import type { Event, TicketTier } from "@/hooks/useEvent";
import { getCustomAttendeeFields, visibleAttendeeFields, validateAttendeeFieldValue, buildAttendeePayload, type FieldError } from "@/lib/attendeeFields";
import { AttendeeExtraFieldInput } from "@/components/event/AttendeeExtraFieldInput";

type FieldKey = "first_name" | "last_name" | "email" | "phone" | "oib" | "institution" | "specialty";

const FIELD_DEFS: Record<FieldKey, { hr: string; en: string; type: string }> = {
  first_name: { hr: "Ime", en: "First Name", type: "text" },
  last_name: { hr: "Prezime", en: "Last Name", type: "text" },
  oib: { hr: "OIB", en: "Tax ID (OIB)", type: "text" },
  email: { hr: "E-mail", en: "Email", type: "email" },
  specialty: { hr: "Specijalnost", en: "Specialty", type: "text" },
  institution: { hr: "Ustanova", en: "Institution", type: "text" },
  phone: { hr: "Telefon", en: "Phone", type: "tel" },
};

const URL_REGEX = /(https?:\/\/[^\s]+)/g;
function renderWithLinks(text: string) {
  return text.split(URL_REGEX).map((part, i) =>
    /^https?:\/\//.test(part) ? (
      <a key={i} href={part} target="_blank" rel="noopener noreferrer" className="text-primary underline underline-offset-2">{part}</a>
    ) : (
      <span key={i}>{part}</span>
    )
  );
}

interface Props {
  event: Event;
  tier: TicketTier;
}

export function SimpleFreeRegistrationForm({ event, tier }: Props) {
  const { lang } = useLanguage();
  const supportsEnglish = ((event as any).supported_languages ?? ["hr"]).includes("en");
  const displayLang: "hr" | "en" = !supportsEnglish ? "hr" : lang === "en" ? "en" : "hr";
  const L = (hr: string, en: string) => (displayLang === "hr" ? hr : en);

  const fields = useMemo<FieldKey[]>(() => {
    const configured = ((event as any).required_attendee_fields ?? []).filter(
      (f: string): f is FieldKey => f in FIELD_DEFS
    );
    return configured.length > 0 ? configured : ["first_name", "last_name", "email"];
  }, [event]);

  const customFields = useMemo(() => getCustomAttendeeFields(event as any), [event]);
  const [customErrors, setCustomErrors] = useState<Record<string, FieldError>>({});

  const [values, setValues] = useState<Record<string, string>>({});
  const [consentChecked, setConsentChecked] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  const setField = (key: string, v: string) => setValues((p) => ({ ...p, [key]: v }));
  const [uploadingCount, setUploadingCount] = useState(0);
  // Conditional custom fields apply only while their condition holds (another answer, or this ticket tier).
  const customValues = Object.fromEntries(customFields.map((f) => [f.key, values[`custom:${f.key}`] ?? ""]));
  const shownCustomFields = visibleAttendeeFields(customFields, customValues, tier.id);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    for (const key of fields) {
      if (key === "oib") continue;
      if (!values[key]?.trim()) {
        toast({ title: L("Molimo popunite sva obavezna polja", "Please fill in all required fields"), variant: "destructive" });
        return;
      }
    }
    if (customFields.length > 0) {
      const errs: Record<string, FieldError> = {};
      for (const f of shownCustomFields) {
        const err = validateAttendeeFieldValue(f, values[`custom:${f.key}`]);
        if (err) errs[f.key] = err;
      }
      setCustomErrors(errs);
      if (Object.keys(errs).length > 0) {
        toast({ title: L("Provjerite označena polja", "Please check the highlighted fields"), variant: "destructive" });
        return;
      }
    }
    if (uploadingCount > 0) {
      toast({ title: L("Pričekajte da se dokument učita.", "Please wait for the document to finish uploading."), variant: "destructive" });
      return;
    }
    if ((event as any).custom_consent_text && !consentChecked) {
      toast({ title: L("Morate prihvatiti uvjete prije prijave", "You must accept the terms before registering"), variant: "destructive" });
      return;
    }

    setSubmitting(true);
    try {
      const firstName = values.first_name ?? "";
      const lastName = values.last_name ?? "";
      const fullName = `${firstName} ${lastName}`.trim() || (values.email ?? "Attendee");

      const { data, error } = await supabase.functions.invoke("create-order", {
        body: {
          event_id: event.id,
          payer_type: "individual",
          payer_name: fullName,
          lang: displayLang,
          terms_accepted: true,
          terms_accepted_at: new Date().toISOString(),
          gdpr_consent_given: true,
          gdpr_consent_at: new Date().toISOString(),
          attendees: [
            {
              first_name: firstName,
              last_name: lastName,
              email: values.email || "",
              phone: values.phone || null,
              ticket_tier_id: tier.id,
              oib: values.oib || null,
              institution: values.institution || null,
              specialty: values.specialty || null,
              ...(customFields.length > 0
                ? {
                    custom_fields: buildAttendeePayload(customValues, shownCustomFields).custom_fields,
                  }
                : {}),
              services: [],
            },
          ],
        },
      });

      if (error || !data?.success) {
        let message = data?.error || error?.message || "Registration failed";
        const ctx = (error as any)?.context;
        if (!data?.error && ctx instanceof Response) {
          const body = await ctx.clone().json().catch(() => null);
          message = body?.error || message;
        }
        throw new Error(message);
      }

      setSuccess(true);
    } catch (err: any) {
      toast({ title: L("Prijava nije uspjela", "Registration failed"), description: err.message ?? "", variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  const eventName = event.name;
  const bannerUrl = (event as any).branding_banner_url;
  const mobileBannerUrl = (event as any).branding_banner_mobile_url;

  if (success) {
    return (
      <div className="min-h-screen bg-background text-foreground">
        <ConvwayoHeader showBackToEvents />
        <div className="container mx-auto px-4 py-20 text-center max-w-lg">
          <h1 className="text-2xl font-bold mb-3">{L("Prijava zaprimljena!", "Registration received!")}</h1>
          <p className="text-muted-foreground">
            {L(`Hvala na prijavi. Potvrdu ćete dobiti na e-mail.`, `Thank you for registering. You'll receive a confirmation by email.`)}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <ConvwayoHeader showBackToEvents />

      {bannerUrl && (
        <section className="w-full overflow-hidden">
          <picture>
            {mobileBannerUrl && <source media="(max-width: 767px)" srcSet={mobileBannerUrl} />}
            <img
              src={bannerUrl}
              alt={`${eventName} banner`}
              className="block w-full h-auto"
            />
          </picture>
        </section>
      )}

      <section className="container mx-auto px-4 py-10 max-w-2xl">
        {(event as any).branding_logo_url && (
          <img
            src={(event as any).branding_logo_url}
            alt={`${eventName} logo`}
            className="h-14 w-auto max-w-[180px] object-contain rounded-lg border border-border bg-white p-2 mb-4 sm:h-20 sm:max-w-[240px]"
          />
        )}
        <h1 className={`text-2xl font-bold mb-1 ${bannerUrl ? 'sr-only' : ''}`}>{eventName}</h1>
        <p className="text-muted-foreground mb-8">{L("Besplatna prijava", "Free registration")}</p>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2">
            {fields.map((key) => {
              const def = FIELD_DEFS[key];
              const wide = key === "email" || key === "institution" || key === "specialty";
              const isOib = key === "oib";
              return (
                <div key={key} className={wide ? "sm:col-span-2" : undefined}>
                  <Label htmlFor={key}>{isOib ? L(def.hr, def.en) : `${L(def.hr, def.en)} *`}</Label>
                  <Input id={key} type={def.type} value={values[key] ?? ""} onChange={(e) => setField(key, e.target.value)} />
                  {isOib && (
                    <p className="text-xs text-muted-foreground mt-1">
                      {L("Unos OIB-a je opcionalan i prikuplja se radi dodjele HLK bodova.", "Providing your Tax ID (OIB) is optional and is collected solely for awarding CME credit points.")}
                    </p>
                  )}
                </div>
              );
            })}
            {shownCustomFields.map((f) => (
              <div key={f.key} className="sm:col-span-2">
                <AttendeeExtraFieldInput
                  id={`custom-${f.key}`}
                  field={f}
                  value={values[`custom:${f.key}`] ?? ""}
                  onChange={(v) => {
                    setField(`custom:${f.key}`, v);
                    if (customErrors[f.key]) setCustomErrors((p) => { const n = { ...p }; delete n[f.key]; return n; });
                  }}
                  lang={displayLang}
                  error={customErrors[f.key]}
                  eventId={event.id}
                  onUploadingChange={(up) => setUploadingCount((c) => Math.max(0, c + (up ? 1 : -1)))}
                />
              </div>
            ))}
          </div>

          {(event as any).custom_consent_text && (
            <div className="flex items-start gap-3 rounded-lg border border-border bg-secondary/30 p-4">
              <Checkbox id="consent" checked={consentChecked} onCheckedChange={(v) => setConsentChecked(v === true)} className="mt-0.5" />
              <Label htmlFor="consent" className="whitespace-pre-line text-xs font-normal text-muted-foreground leading-relaxed cursor-pointer">
                {renderWithLinks((event as any).custom_consent_text)}
              </Label>
            </div>
          )}

          <Button type="submit" size="lg" className="w-full text-lg" disabled={submitting || uploadingCount > 0 || (!!(event as any).custom_consent_text && !consentChecked)}>
            {submitting ? L("Slanje...", "Submitting...") : L("Pošalji", "Submit")}
          </Button>
        </form>
      </section>
    </div>
  );
}
