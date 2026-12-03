import { describe, expect, it } from "vitest";
import { buildSupply } from "../test/fixtures";
import { byListingOrder, isListableInAnalysis, isListableToday } from "./supplyListability";

const ENABLED = buildSupply({ id: "a", enabled: true, statusEffectiveDate: null });
const DATED_DISABLED = buildSupply({ id: "b", enabled: false, statusEffectiveDate: "2026-07-15" });
const LEGACY_DISABLED = buildSupply({ id: "c", enabled: false, statusEffectiveDate: null });
const PLANT_SUPPLY = buildSupply({ id: "p", enabled: true, statusEffectiveDate: null, plant: { id: "TEST-PLANT-ID", name: "TEST-PLANT-NAME" } });

describe("isListableInAnalysis", () => {
  it("UI-HIS-001 lists an enabled supply, and a plant's own supply", () => {
    expect(isListableInAnalysis(ENABLED)).toBe(true);
    expect(isListableInAnalysis(PLANT_SUPPLY)).toBe(true);
  });

  it("UI-HIS-001 lists a disabled supply whose exit is dated", () => {
    expect(isListableInAnalysis(DATED_DISABLED)).toBe(true);
  });

  it("UI-HIS-001 leaves out a disabled supply with no dated exit", () => {
    expect(isListableInAnalysis(LEGACY_DISABLED)).toBe(false);
  });

  it("UI-HIS-001 lists an enabled supply whatever its last change's date", () => {
    expect(isListableInAnalysis({ enabled: true, statusEffectiveDate: "2026-03-01" })).toBe(true);
  });
});

describe("isListableToday", () => {
  it("UI-TDY-002 lists an enabled supply, and leaves a plant's own supply to the page", () => {
    expect(isListableToday(ENABLED)).toBe(true);
    expect(isListableToday(PLANT_SUPPLY)).toBe(true);
  });

  it("UI-TDY-002 leaves out a disabled supply, dated or not", () => {
    expect(isListableToday(DATED_DISABLED)).toBe(false);
    expect(isListableToday(LEGACY_DISABLED)).toBe(false);
  });
});

describe("byListingOrder", () => {
  it("UI-HIS-001 keeps the enabled supplies first, in the listing's order, then the disabled ones, the most recent exit first", () => {
    const listing = [
      buildSupply({ id: "left-in-march", enabled: false, statusEffectiveDate: "2026-03-01" }),
      buildSupply({ id: "second", enabled: true, statusEffectiveDate: null }),
      buildSupply({ id: "left-in-july", enabled: false, statusEffectiveDate: "2026-07-15" }),
      buildSupply({ id: "first", enabled: true, statusEffectiveDate: "2026-05-01" }),
    ];

    expect([...listing].sort(byListingOrder).map((supply) => supply.id)).toEqual(["second", "first", "left-in-july", "left-in-march"]);
  });
});
