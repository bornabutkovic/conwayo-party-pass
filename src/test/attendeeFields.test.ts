import { describe, it, expect } from "vitest";
import { getExtraAttendeeFields, validateAttendeeFieldValue, buildAttendeePayload, type AttendeeField } from "@/lib/attendeeFields";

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
