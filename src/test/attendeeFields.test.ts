import { describe, it, expect } from "vitest";
import { getExtraAttendeeFields, validateAttendeeFieldValue, buildAttendeePayload, visibleAttendeeFields, attendeeFieldNote, registrationFileError, type AttendeeField } from "@/lib/attendeeFields";

const f = (p: Partial<AttendeeField>): AttendeeField => ({ key: "k", label: { hr: "K", en: "K" }, type: "text", required: false, predefined: false, ...p });

describe("attendee fields", () => {
  it("returns nothing for an event with no extra fields", () => {
    expect(getExtraAttendeeFields({ required_attendee_fields: ["first_name", "last_name", "email"], attendee_field_defs: null })).toEqual([]);
    expect(getExtraAttendeeFields({})).toEqual([]);
  });

  it("lists predefined keys then valid custom fields, ignoring malformed ones", () => {
    const fields = getExtraAttendeeFields({
      required_attendee_fields: ["first_name", "email", "oib", "phone", "bogus"],
      attendee_field_defs: [
        { key: "diet", label: { hr: "Prehrana", en: "Diet" }, type: "select", required: true, options: ["A", "B"] },
        { key: "nosel", label: { hr: "X" }, type: "select" },
        { key: "", label: { hr: "X" }, type: "text" },
        { key: "bad", label: { hr: "X" }, type: "date" },
        "junk",
      ],
    });
    expect(fields.map((x) => x.key)).toEqual(["oib", "phone", "diet"]);
    expect(fields[0].required).toBe(true);
  });

  it("requires a value only when the field is required", () => {
    expect(validateAttendeeFieldValue(f({ required: true }), " ")).not.toBeNull();
    expect(validateAttendeeFieldValue(f({ required: false }), "")).toBeNull();
  });

  it("checks OIB check digit, email, phone, select and text length", () => {
    expect(validateAttendeeFieldValue(f({ type: "oib" }), "69435151530")).toBeNull();
    expect(validateAttendeeFieldValue(f({ type: "oib" }), "69435151531")).not.toBeNull();
    expect(validateAttendeeFieldValue(f({ type: "oib" }), "123")).not.toBeNull();
    expect(validateAttendeeFieldValue(f({ type: "email" }), "a@b.hr")).toBeNull();
    expect(validateAttendeeFieldValue(f({ type: "email" }), "a@b")).not.toBeNull();
    expect(validateAttendeeFieldValue(f({ type: "phone" }), "+385 91 123 4567")).toBeNull();
    expect(validateAttendeeFieldValue(f({ type: "phone" }), "12345")).not.toBeNull();
    expect(validateAttendeeFieldValue(f({ type: "phone" }), "091-123-456")).not.toBeNull();
    expect(validateAttendeeFieldValue(f({ type: "select", options: ["A"] }), "A")).toBeNull();
    expect(validateAttendeeFieldValue(f({ type: "select", options: ["A"] }), "C")).not.toBeNull();
    expect(validateAttendeeFieldValue(f({}), "x".repeat(200))).toBeNull();
    expect(validateAttendeeFieldValue(f({}), "x".repeat(201))).not.toBeNull();
  });

  it("splits values into columns and custom_fields", () => {
    const fields = getExtraAttendeeFields({ required_attendee_fields: ["oib"], attendee_field_defs: [{ key: "diet", label: "Diet", type: "text" }] });
    expect(buildAttendeePayload({ oib: " 69435151530 ", diet: "vegan", stray: "x" }, fields)).toEqual({
      oib: "69435151530", institution: null, specialty: null, phone: null, custom_fields: { diet: "vegan" },
    });
  });
});

describe("conditional attendee fields, notes and documents", () => {
  const event = {
    attendee_field_defs: [
      { key: "status", label: "Status", type: "select", options: ["student", "doctor"], notes: [{ equals: "student", hr: "Priložite potvrdu", en: "Attach proof" }] },
      { key: "proof", label: "Proof", type: "file", required: true, show_if: { key: "status", equals: "student" } },
      { key: "year", label: "Year", type: "text", required: true, show_if: { key: "proof", equals: "x" } },
      { key: "vip", label: "VIP", type: "text", required: true, show_if: { tier_ids: ["tier-vip"] } },
    ],
  };
  const fields = getExtraAttendeeFields(event);
  const keys = (values: Record<string, string>, tier: string | string[]) => visibleAttendeeFields(fields, values, tier).map((x) => x.key);

  it("shows a field only while the other field has the expected value", () => {
    expect(keys({}, "tier-a")).toEqual(["status"]);
    expect(keys({ status: "doctor" }, "tier-a")).toEqual(["status"]);
    expect(keys({ status: "student" }, "tier-a")).toEqual(["status", "proof"]);
  });

  it("hides a field whose controlling field is itself hidden", () => {
    expect(keys({ status: "doctor", proof: "x" }, "tier-a")).toEqual(["status"]);
    expect(keys({ status: "student", proof: "x" }, "tier-a")).toEqual(["status", "proof", "year"]);
  });

  it("shows a tier-bound field only for the listed ticket tiers", () => {
    expect(keys({}, "tier-vip")).toEqual(["status", "vip"]);
    expect(keys({}, ["tier-a", "tier-vip"])).toEqual(["status", "vip"]);
    expect(keys({}, null)).toEqual(["status"]);
  });

  it("saves only the fields that are shown", () => {
    const values = { status: "doctor", proof: "left-over", vip: "yes" };
    expect(buildAttendeePayload(values, visibleAttendeeFields(fields, values, "tier-a")).custom_fields).toEqual({ status: "doctor" });
  });

  it("returns the note matching the current value", () => {
    expect(attendeeFieldNote(fields[0], "student", "hr")).toBe("Priložite potvrdu");
    expect(attendeeFieldNote(fields[0], "student", "en")).toBe("Attach proof");
    expect(attendeeFieldNote(fields[0], "doctor", "en")).toBeNull();
  });

  it("accepts a document value only as an uploaded storage path", () => {
    const file = fields[1];
    expect(validateAttendeeFieldValue(file, "bbbbbbbb-0000-0000-0000-000000000001/3f2c1a9e-1111-4222-8333-444455556666.pdf")).toBeNull();
    expect(validateAttendeeFieldValue(file, "https://evil.example/x.pdf")).not.toBeNull();
    expect(validateAttendeeFieldValue(file, "bbbbbbbb-0000-0000-0000-000000000001/3f2c1a9e-1111-4222-8333-444455556666.exe")).not.toBeNull();
    expect(validateAttendeeFieldValue(file, "")).not.toBeNull();
  });

  it("rejects documents of the wrong type or over 5 MB", () => {
    expect(registrationFileError({ name: "a.pdf", type: "application/pdf", size: 1000 })).toBeNull();
    expect(registrationFileError({ name: "a.png", type: "image/png", size: 5 * 1024 * 1024 })).toBeNull();
    expect(registrationFileError({ name: "a.docx", type: "application/msword", size: 1000 })).not.toBeNull();
    expect(registrationFileError({ name: "a.pdf", type: "application/pdf", size: 5 * 1024 * 1024 + 1 })).not.toBeNull();
  });
});
