import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { COUNTRIES } from "@/lib/countries";

export interface AccommodationPayer {
  enabled: boolean;
  type: "company" | "sponsor";
  name: string;
  oib: string;
  address: string;
  city: string;
  postalCode: string;
  countryCode: string;
  billingEmail: string;
}

export const EMPTY_ACCOMMODATION_PAYER: AccommodationPayer = {
  enabled: false, type: "company", name: "", oib: "", address: "", city: "", postalCode: "", countryCode: "HR", billingEmail: "",
};

const EMAIL_RE = /^[^@\s,;]+@[^@\s,;]+\.[^@\s,;]+$/;

/** First problem with a separate accommodation payer, or null when it can be submitted. */
export function accommodationPayerError(p: AccommodationPayer, lang: "hr" | "en"): string | null {
  const L = (hr: string, en: string) => (lang === "hr" ? hr : en);
  if (!p.enabled) return null;
  if (p.type === "sponsor") {
    return p.name.trim() ? null : L("Upišite naziv sponzora koji plaća smještaj.", "Enter the name of the sponsor paying for accommodation.");
  }
  if (!p.name.trim()) return L("Upišite naziv tvrtke koja plaća smještaj.", "Enter the name of the company paying for accommodation.");
  if (p.countryCode === "HR" && !/^\d{11}$/.test(p.oib.trim())) {
    return L("OIB platitelja smještaja mora imati točno 11 znamenki.", "The accommodation payer's OIB must have exactly 11 digits.");
  }
  if (!p.address.trim() || !p.city.trim() || !p.postalCode.trim()) {
    return L("Upišite potpunu adresu platitelja smještaja (ulica, grad, poštanski broj).", "Enter the accommodation payer's full address (street, city, postal code).");
  }
  if (!EMAIL_RE.test(p.billingEmail.trim())) {
    return L("Upišite ispravnu e-mail adresu za ponudu za smještaj.", "Enter a valid e-mail address for the accommodation quote.");
  }
  return null;
}

interface Props {
  value: AccommodationPayer;
  onChange: (next: AccommodationPayer) => void;
  lang: "hr" | "en";
}

/** Optional separate payer for the accommodation: a company (full billing details) or a sponsor (name only). */
export function AccommodationPayerFields({ value, onChange, lang }: Props) {
  const L = (hr: string, en: string) => (lang === "hr" ? hr : en);
  const patch = (p: Partial<AccommodationPayer>) => onChange({ ...value, ...p });
  const types: Array<{ id: "company" | "sponsor"; label: string }> = [
    { id: "company", label: L("Tvrtka", "Company") },
    { id: "sponsor", label: L("Sponzor", "Sponsor") },
  ];

  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <label className="flex cursor-pointer items-center gap-3 text-sm font-medium text-foreground">
        <input
          type="checkbox"
          checked={value.enabled}
          onChange={(e) => patch({ enabled: e.target.checked })}
          className="h-4 w-4 rounded border-input text-primary accent-primary"
        />
        {L("Smještaj plaća netko drugi", "Accommodation is paid by someone else")}
      </label>

      {value.enabled && (
        <div className="mt-4 space-y-4">
          <RadioGroup
            value={value.type}
            onValueChange={(v) => patch({ type: v === "sponsor" ? "sponsor" : "company" })}
            className="grid grid-cols-2 gap-3"
          >
            {types.map((t) => (
              <label
                key={t.id}
                htmlFor={`acc-payer-${t.id}`}
                className={`flex cursor-pointer items-center gap-3 rounded-lg border-2 p-3 text-sm transition-colors ${
                  value.type === t.id ? "border-primary bg-primary/5" : "border-border bg-card hover:border-muted-foreground/30"
                }`}
              >
                <RadioGroupItem value={t.id} id={`acc-payer-${t.id}`} />
                <span className="font-medium text-foreground">{t.label}</span>
              </label>
            ))}
          </RadioGroup>

          {value.type === "sponsor" ? (
            <div>
              <Label htmlFor="acc-payer-name">{L("Naziv sponzora", "Sponsor name")} *</Label>
              <Input id="acc-payer-name" value={value.name} maxLength={200} onChange={(e) => patch({ name: e.target.value })} />
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Label htmlFor="acc-payer-name">{L("Naziv tvrtke", "Company name")} *</Label>
                <Input id="acc-payer-name" value={value.name} maxLength={200} onChange={(e) => patch({ name: e.target.value })} />
              </div>
              <div>
                <Label htmlFor="acc-payer-oib">{value.countryCode === "HR" ? "OIB *" : "VAT ID"}</Label>
                <Input id="acc-payer-oib" value={value.oib} maxLength={20} onChange={(e) => patch({ oib: e.target.value })} />
              </div>
              <div>
                <Label htmlFor="acc-payer-country">{L("Država", "Country")} *</Label>
                <Select value={value.countryCode} onValueChange={(countryCode) => patch({ countryCode })}>
                  <SelectTrigger id="acc-payer-country"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {COUNTRIES.map((c) => <SelectItem key={c.code} value={c.code}>{c.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="sm:col-span-2">
                <Label htmlFor="acc-payer-address">{L("Ulica i broj", "Street and number")} *</Label>
                <Input id="acc-payer-address" value={value.address} maxLength={200} onChange={(e) => patch({ address: e.target.value })} />
              </div>
              <div>
                <Label htmlFor="acc-payer-city">{L("Grad", "City")} *</Label>
                <Input id="acc-payer-city" value={value.city} maxLength={100} onChange={(e) => patch({ city: e.target.value })} />
              </div>
              <div>
                <Label htmlFor="acc-payer-postal">{L("Poštanski broj", "Postal code")} *</Label>
                <Input id="acc-payer-postal" value={value.postalCode} maxLength={20} onChange={(e) => patch({ postalCode: e.target.value })} />
              </div>
              <div className="sm:col-span-2">
                <Label htmlFor="acc-payer-email">{L("E-mail za ponudu", "Billing e-mail")} *</Label>
                <Input id="acc-payer-email" type="email" value={value.billingEmail} maxLength={255} onChange={(e) => patch({ billingEmail: e.target.value })} />
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">
            {L(
              "Za smještaj će ovom platitelju biti poslana zasebna ponuda.",
              "A separate quote for the accommodation will be sent to this payer.",
            )}
          </p>
        </div>
      )}
    </div>
  );
}
