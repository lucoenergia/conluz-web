import { describe, expect, it } from "vitest";
import { monthLabel, monthPhrase, toMonthParam } from "./calendarMonth";

describe("calendar months", () => {
  it("writes a month as the API does, YYYY-MM", () => {
    expect(toMonthParam({ year: 2026, month: 3 })).toBe("2026-03");
    expect(toMonthParam({ year: 2026, month: 11 })).toBe("2026-11");
  });

  it("names a month inside a sentence, in lowercase", () => {
    expect(monthPhrase("2025-12")).toBe("diciembre de 2025");
  });

  it("labels a month for a selector, capitalised", () => {
    expect(monthLabel("2025-12")).toBe("Diciembre de 2025");
  });
});
