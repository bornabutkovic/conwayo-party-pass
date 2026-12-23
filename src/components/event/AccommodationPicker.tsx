import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { COUNTRIES } from "@/lib/countries";
import {
  arrivalOptions,
  departureOptions,
  formatAccDate,
  nightsBetween,
  nightsLabel,
  rateLabel,
  rateUnavailable,
  resolveSelection,
  selectionError,
  type AccHotel,
  type AccLang,
  type AccPoolUse,
  type AccSelection,
} from "@/lib/accommodation";

interface AccommodationPickerProps {
  idPrefix: string;
  offer: AccHotel[];
  value: AccSelection | undefined;
  onChange: (next: AccSelection | undefined) => void;
  /** Rooms the other attendees in this form already hold. */
  others: AccPoolUse[];
  lang: AccLang;
  currency: string;
  /** Offer the "I share a room someone else already booked" option (event opt-in). */
  roommateEnabled?: boolean;
  /** Name of the person who booked the shared room; undefined = option not chosen. */
  roommateName?: string;
  onRoommateChange?: (name: string | undefined) => void;
}

/** Optional accommodation booking for one attendee: hotel, room type, dates, roommate and country. */
export function AccommodationPicker({ idPrefix, offer, value, onChange, others, lang, currency, roommateEnabled, roommateName, onRoommateChange }: AccommodationPickerProps) {
  const sharing = !!roommateEnabled && roommateName !== undefined;
  const L = (hr: string, en: string) => (lang === "hr" ? hr : en);
  const money = (n: number) => `${n.toFixed(2)} ${currency}`;

  const hotel = value ? offer.find(h => h.id === value.hotelId) : undefined;
  const rate = hotel?.rates.find(r => r.id === value?.rateId);
  const resolved = resolveSelection(offer, value);
  const error = value && resolved ? selectionError(offer, value, others) : null;
  const arrivals = hotel && rate ? arrivalOptions(hotel, rate, others) : [];
  const departures = hotel && rate && value?.checkIn ? departureOptions(hotel, rate, value.checkIn, others) : [];

  const toggle = (checked: boolean) => {
    if (!checked) return onChange(undefined);
    if (sharing) onRoommateChange?.(undefined);
    onChange({ hotelId: offer[0]?.id ?? "", rateId: "", checkIn: "", checkOut: "", secondGuestName: "", countryCode: "HR" });
  };
  const patch = (p: Partial<AccSelection>) => value && onChange({ ...value, ...p });

  const pickRate = (rateId: string) => {
    const next = hotel?.rates.find(r => r.id === rateId);
    patch({ rateId, ...(next?.occupancy === 2 ? {} : { secondGuestName: "" }) });
  };
  const pickArrival = (checkIn: string) => {
    if (!hotel || !rate || !value) return;
    const stillValid = departureOptions(hotel, rate, checkIn, others).some(d => d.date === value.checkOut && !d.disabled);
    patch({ checkIn, checkOut: stillValid ? value.checkOut : "" });
  };

  return (
    <div>
      <label className="flex cursor-pointer items-center gap-3 text-sm text-foreground">
        <input
          type="checkbox"
          checked={!!value}
          onChange={(e) => toggle(e.target.checked)}
          className="h-4 w-4 rounded border-input text-primary accent-primary"
        />
        {L("Želim rezervirati smještaj", "I want to book accommodation")}
      </label>

      {roommateEnabled && (
        <div className="mt-3">
          <label className="flex cursor-pointer items-start gap-3 text-sm text-foreground">
            <input
              type="checkbox"
              checked={sharing}
              onChange={(e) => {
                if (e.target.checked && value) onChange(undefined);
                onRoommateChange?.(e.target.checked ? "" : undefined);
              }}
              className="mt-0.5 h-4 w-4 rounded border-input text-primary accent-primary"
            />
            {L(
              "Dijelim sobu koju je druga osoba već rezervirala i platila",
              "I share a room that another person has already booked and paid",
            )}
          </label>
          {sharing && (
            <div className="mt-3 sm:max-w-sm">
              <Label htmlFor={`${idPrefix}-roommate`} className="text-xs">
                {L("Ime i prezime osobe s kojom dijelite sobu", "First and last name of your roommate")} *
              </Label>
              <Input
                id={`${idPrefix}-roommate`}
                value={roommateName ?? ""}
                maxLength={200}
                onChange={(e) => onRoommateChange?.(e.target.value)}
              />
            </div>
          )}
        </div>
      )}

      {value && (
        <div className="mt-4 space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor={`${idPrefix}-hotel`} className="text-xs">{L("Hotel", "Hotel")} *</Label>
              <Select
                value={value.hotelId}
                onValueChange={(hotelId) => patch({ hotelId, rateId: "", checkIn: "", checkOut: "", secondGuestName: "" })}
              >
                <SelectTrigger id={`${idPrefix}-hotel`}><SelectValue placeholder={L("Odaberite hotel", "Choose a hotel")} /></SelectTrigger>
                <SelectContent>
                  {offer.map(h => <SelectItem key={h.id} value={h.id}>{h.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor={`${idPrefix}-rate`} className="text-xs">{L("Vrsta sobe", "Room type")} *</Label>
              <Select value={value.rateId} onValueChange={pickRate} disabled={!hotel}>
                <SelectTrigger id={`${idPrefix}-rate`} className="h-auto min-h-10 text-left [&>span]:line-clamp-none [&>span]:whitespace-normal [&>svg]:shrink-0">
                  <SelectValue placeholder={L("Odaberite vrstu sobe", "Choose a room type")} />
                </SelectTrigger>
                <SelectContent>
                  {(hotel?.rates ?? []).map(r => {
                    const full = rateUnavailable(hotel!, r, value.checkIn, value.checkOut, others);
                    return (
                      <SelectItem key={r.id} value={r.id} disabled={full && r.id !== value.rateId}>
                        {rateLabel(r, lang)} — {money(r.price_per_night)} {L("po sobi / noć", "per room / night")}
                        {full ? ` · ${L("Rasprodano", "Sold out")}` : ""}
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            </div>
          </div>

          {hotel && (
            <p className="text-xs text-muted-foreground">
              {hotel.address ? `${hotel.address} · ` : ""}
              {L("Minimalni boravak", "Minimum stay")}: {nightsLabel(hotel.min_nights, lang)}
              {hotel.booking_deadline ? ` · ${L("Rok za rezervaciju", "Booking deadline")}: ${formatAccDate(hotel.booking_deadline)}` : ""}
            </p>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor={`${idPrefix}-in`} className="text-xs">{L("Dolazak", "Arrival")} *</Label>
              <Select value={value.checkIn} onValueChange={pickArrival} disabled={!rate}>
                <SelectTrigger id={`${idPrefix}-in`}><SelectValue placeholder={L("Datum dolaska", "Arrival date")} /></SelectTrigger>
                <SelectContent>
                  {arrivals.map(a => (
                    <SelectItem key={a.date} value={a.date} disabled={a.disabled && a.date !== value.checkIn}>
                      {formatAccDate(a.date)}{a.disabled ? ` · ${L("Rasprodano", "Sold out")}` : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor={`${idPrefix}-out`} className="text-xs">{L("Odlazak", "Departure")} *</Label>
              <Select value={value.checkOut} onValueChange={(checkOut) => patch({ checkOut })} disabled={!rate || !value.checkIn}>
                <SelectTrigger id={`${idPrefix}-out`}><SelectValue placeholder={L("Datum odlaska", "Departure date")} /></SelectTrigger>
                <SelectContent>
                  {departures.map(d => (
                    <SelectItem key={d.date} value={d.date} disabled={d.disabled && d.date !== value.checkOut}>
                      {formatAccDate(d.date)} · {nightsLabel(d.nights, lang)}
                      {d.reason === "sold_out" ? ` · ${L("Rasprodano", "Sold out")}` : ""}
                      {d.reason === "min_nights" ? ` · ${L("ispod minimalnog boravka", "below minimum stay")}` : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {resolved && !error && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-primary/30 bg-primary/5 px-3 py-2 text-sm">
              <span className="text-foreground">
                {nightsLabel(nightsBetween(value.checkIn, value.checkOut), lang)} × {money(resolved.rate.price_per_night)}
              </span>
              <span className="font-semibold text-primary">{money(resolved.total)}</span>
            </div>
          )}
          {error && (
            <p className="text-xs text-destructive" role="alert">
              {error === "min_nights"
                ? L(`Minimalni boravak je ${nightsLabel(resolved!.hotel.min_nights, lang)}.`, `The minimum stay is ${nightsLabel(resolved!.hotel.min_nights, lang)}.`)
                : L("Odabrana soba nije slobodna u cijelom odabranom razdoblju. Promijenite datume ili vrstu sobe.", "The selected room is not available for the whole period. Please change the dates or the room type.")}
            </p>
          )}

          {rate?.occupancy === 2 && (
            <div>
              <Label htmlFor={`${idPrefix}-guest`} className="text-xs">{L("Ime osobe s kojom dijelite sobu", "Name of the person you share the room with")}</Label>
              <Input
                id={`${idPrefix}-guest`}
                value={value.secondGuestName}
                maxLength={200}
                onChange={(e) => patch({ secondGuestName: e.target.value })}
                placeholder={L("Neobavezno", "Optional")}
              />
              <p className="mt-1 text-xs text-muted-foreground">
                {L(
                  "Osoba koja rezervira plaća cijelu sobu. Ako se i vaš cimer prijavljuje, sobu rezervira samo jedno od vas.",
                  "The person booking pays for the whole room. If your roommate is registering too, only one of you books the room.",
                )}
              </p>
            </div>
          )}

          <div className="sm:max-w-xs">
            <Label htmlFor={`${idPrefix}-country`} className="text-xs">{L("Država gosta", "Guest's country")} *</Label>
            <Select value={value.countryCode || "HR"} onValueChange={(countryCode) => patch({ countryCode })}>
              <SelectTrigger id={`${idPrefix}-country`}><SelectValue /></SelectTrigger>
              <SelectContent>
                {COUNTRIES.map(c => <SelectItem key={c.code} value={c.code}>{c.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </div>
      )}
    </div>
  );
}
