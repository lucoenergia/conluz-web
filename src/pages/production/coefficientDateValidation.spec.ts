import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { dateChanged, getCoefficientDateDisabledReason, isCoefficientDateValid } from "./coefficientDateValidation";

// 17 November 2026 in Madrid.
const TODAY = "2026-11-17";
const TOMORROW = "2026-11-18";
const YESTERDAY = "2026-11-16";

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-11-17T10:00:00Z"));
});

afterEach(() => {
  vi.useRealTimers();
});

describe("isCoefficientDateValid", () => {
  it("is false when the date is null", () => {
    expect(isCoefficientDateValid(null, null)).toBe(false);
  });

  it("is false when the field holds a half-typed date the picker refuses", () => {
    expect(isCoefficientDateValid(null, "invalidDate")).toBe(false);
  });

  it("is false when the date is after today", () => {
    expect(isCoefficientDateValid(TOMORROW, null)).toBe(false);
  });

  it("is true when the date is today", () => {
    expect(isCoefficientDateValid(TODAY, null)).toBe(true);
  });

  it("is true when the date is in the past", () => {
    expect(isCoefficientDateValid(YESTERDAY, null)).toBe(true);
  });

  it("is false when the picker itself reports an error, even for an otherwise valid date", () => {
    expect(isCoefficientDateValid(YESTERDAY, "invalidDate")).toBe(false);
  });
});

describe("getCoefficientDateDisabledReason", () => {
  it("asks the user to pick a date when none is selected", () => {
    expect(getCoefficientDateDisabledReason(null, null, false, "Guardando…")).toBe("Selecciona una fecha");
  });

  it("reports an invalid/future date distinctly from an empty one", () => {
    expect(getCoefficientDateDisabledReason(TOMORROW, null, false, "Guardando…")).toBe("La fecha no puede ser futura ni inválida");
  });

  it("reports a half-typed date as invalid, not as missing", () => {
    expect(getCoefficientDateDisabledReason(null, "invalidDate", false, "Guardando…")).toBe(
      "La fecha no puede ser futura ni inválida",
    );
  });

  it("uses the caller's own pending copy once the date is valid but the mutation is in flight", () => {
    expect(getCoefficientDateDisabledReason(TODAY, null, true, "Aplicando la fecha…")).toBe("Aplicando la fecha…");
  });

  it("is null once the date is valid and nothing is pending", () => {
    expect(getCoefficientDateDisabledReason(TODAY, null, false, "Guardando…")).toBeNull();
  });
});

describe("dateChanged", () => {
  it("is false for the day the field opened with", () => {
    expect(dateChanged("2026-03-01", "2026-03-01")).toBe(false);
  });

  it("is true for another day, or an emptied field", () => {
    expect(dateChanged("2026-03-02", "2026-03-01")).toBe(true);
    expect(dateChanged(null, "2026-03-01")).toBe(true);
  });

  it("is true for a half-typed date, whatever the field opened with", () => {
    expect(dateChanged(null, null, "invalidDate")).toBe(true);
  });
});
