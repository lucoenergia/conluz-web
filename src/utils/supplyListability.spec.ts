import { describe, expect, it } from "vitest";
import { buildSupply } from "../test/fixtures";
import { isListableInAnalysis, isListableToday } from "./supplyListability";

const ENABLED = buildSupply({ id: "a", enabled: true, statusEffectiveDate: null });
const DATED_DISABLED = buildSupply({ id: "b", enabled: false, statusEffectiveDate: "2026-07-15" });
const LEGACY_DISABLED = buildSupply({ id: "c", enabled: false, statusEffectiveDate: null });
const PLANT_SUPPLY = buildSupply({ id: "p", enabled: true, statusEffectiveDate: null, plant: { id: "TEST-PLANT-ID", name: "TEST-PLANT-NAME" } });

describe("isListableInAnalysis", () => {
  it("UI-HIS-001 lists an enabled supply, and a plant's own supply", () => {
    expect(isListableInAnalysis(ENABLED)).toBe(true);
    expect(isListableInAnalysis(PLANT_SUPPLY)).toBe(true);
  });

  it("UI-HIS-001 leaves out a disabled supply", () => {
    expect(isListableInAnalysis(DATED_DISABLED)).toBe(false);
    expect(isListableInAnalysis(LEGACY_DISABLED)).toBe(false);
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
