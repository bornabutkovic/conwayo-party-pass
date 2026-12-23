// Per-event opt-in registration options (events.registration_options). Everything defaults to off,
// so an event without options behaves exactly as before. The create-order edge function re-checks them.

export interface RegistrationOptions {
  /** Accommodation may be billed to a different payer than the tickets. */
  accommodationPayer: boolean;
  /** Attendees may state that they share a room someone else booked. */
  roommateNote: boolean;
  /** "Sponsor" is offered as a payer. */
  sponsorPayer: boolean;
  /** Name of the organizer that covers the fee, or null when the option is off. */
  organizerPayerName: string | null;
}

export function parseRegistrationOptions(raw: unknown): RegistrationOptions {
  const o = raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as Record<string, any>) : {};
  const org = o.organizer_payer && typeof o.organizer_payer === "object" ? o.organizer_payer : null;
  const orgName = org?.enabled === true && typeof org.name === "string" ? org.name.trim() : "";
  return {
    accommodationPayer: o.accommodation_payer === true,
    roommateNote: o.roommate_note === true,
    sponsorPayer: o.sponsor_payer === true,
    organizerPayerName: orgName || null,
  };
}
