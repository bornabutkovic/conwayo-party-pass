import { describe, it, expect } from "vitest";
import {
  accErrorMessage,
  arrivalOptions,
  departureOptions,
  freeRooms,
  nightsBetween,
  parseAccommodationOffer,
  rateUnavailable,
  resolveSelection,
  selectionError,
  type AccSelection,
} from "@/lib/accommodation";

const offer = parseAccommodationOffer([
  {
    id: "h1", name: "Hotel Palace", address: "Trg 1", min_nights: 2, booking_deadline: "2026-12-01",
    rates: [
      { id: "r1", pool_id: "p1", occupancy: 1, board: "breakfast", price_per_night: 120, translations: {} },
      { id: "r2", pool_id: "p1", occupancy: 2, board: "breakfast", price_per_night: 150.5, translations: {} },
    ],
    nights: [
      { pool_id: "p1", night: "2026-12-10", free: 2 },
      { pool_id: "p1", night: "2026-12-11", free: 1 },
      { pool_id: "p1", night: "2026-12-12", free: 0 },
      { pool_id: "p1", night: "2026-12-13", free: 3 },
    ],
  },
  { id: "h2", name: "No rates", min_nights: 1, rates: null, nights: null },
]);
const hotel = offer[0];
const sel = (p: Partial<AccSelection>): AccSelection => ({ hotelId: "h1", rateId: "r1", checkIn: "", checkOut: "", secondGuestName: "", countryCode: "HR", ...p });

describe("accommodation offer", () => {
  it("shows nothing when the offer is empty or malformed, and drops hotels without room types", () => {
    expect(parseAccommodationOffer([])).toEqual([]);
    expect(parseAccommodationOffer(null)).toEqual([]);
    expect(parseAccommodationOffer({ message: "error" })).toEqual([]);
    expect(offer.map(h => h.id)).toEqual(["h1"]);
  });

  it("prices a stay per room per night", () => {
    expect(nightsBetween("2026-12-10", "2026-12-12")).toBe(2);
    expect(nightsBetween("2026-12-12", "2026-12-10")).toBe(0);
    expect(resolveSelection(offer, sel({ rateId: "r2", checkIn: "2026-12-10", checkOut: "2026-12-12" }))?.total).toBe(301);
    expect(resolveSelection(offer, sel({ checkIn: "2026-12-10" }))).toBeNull();
  });

  it("enforces the hotel's minimum stay", () => {
    expect(selectionError(offer, sel({ checkIn: "2026-12-10", checkOut: "2026-12-11" }))).toBe("min_nights");
    expect(selectionError(offer, sel({ checkIn: "2026-12-10", checkOut: "2026-12-12" }))).toBeNull();
    const dep = departureOptions(hotel, hotel.rates[0], "2026-12-10");
    expect(dep[0]).toMatchObject({ date: "2026-12-11", nights: 1, disabled: true, reason: "min_nights" });
    expect(dep[1]).toMatchObject({ date: "2026-12-12", nights: 2, disabled: false });
  });

  it("disables a range when any night in it has no free room", () => {
    expect(selectionError(offer, sel({ checkIn: "2026-12-11", checkOut: "2026-12-13" }))).toBe("sold_out");
    expect(rateUnavailable(hotel, hotel.rates[0], "2026-12-11", "2026-12-13")).toBe(true);
    expect(rateUnavailable(hotel, hotel.rates[0], "2026-12-10", "2026-12-12")).toBe(false);
    expect(arrivalOptions(hotel, hotel.rates[0]).find(a => a.date === "2026-12-12")?.disabled).toBe(true);
    expect(departureOptions(hotel, hotel.rates[0], "2026-12-10")[2]).toMatchObject({ date: "2026-12-13", disabled: true, reason: "sold_out" });
  });

  it("only offers nights the hotel lists", () => {
    expect(selectionError(offer, sel({ checkIn: "2026-12-13", checkOut: "2026-12-15" }))).toBe("not_offered");
    expect(departureOptions(hotel, hotel.rates[0], "2026-12-13").map(d => d.date)).toEqual(["2026-12-14"]);
  });

  it("counts rooms already chosen by other attendees in the same form", () => {
    const other = [{ poolId: "p1", checkIn: "2026-12-10", checkOut: "2026-12-12" }];
    expect(freeRooms(hotel, "p1", "2026-12-10", other)).toBe(1);
    expect(freeRooms(hotel, "p1", "2026-12-11", other)).toBe(0);
    expect(freeRooms(hotel, "p1", "2026-12-12", other)).toBe(0);
    expect(selectionError(offer, sel({ checkIn: "2026-12-10", checkOut: "2026-12-12" }), other)).toBe("sold_out");
    // Without dates: no run of 2 free consecutive nights is left once the other room is taken.
    expect(rateUnavailable(hotel, hotel.rates[0], "", "", other)).toBe(true);
    expect(rateUnavailable(hotel, hotel.rates[0], "", "")).toBe(false);
  });

  it("maps server error codes to readable messages in both languages", () => {
    expect(accErrorMessage("ACC_SOLD_OUT", "2026-12-11", "hr")).toContain("11.12.2026.");
    expect(accErrorMessage("ACC_MIN_NIGHTS", "2", "en")).toContain("2 nights");
    expect(accErrorMessage("ACC_DEADLINE_PASSED", null, "hr")).toBe("Rok za rezervaciju smještaja je istekao.");
    expect(accErrorMessage("ACC_SOMETHING_NEW", null, "en")).toContain("failed");
  });
});
