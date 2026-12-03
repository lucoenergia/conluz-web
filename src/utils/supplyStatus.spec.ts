import { describe, expect, it } from "vitest";
import { supplyExitNote } from "./supplyStatus";

describe("supplyExitNote", () => {
  it("UI-HIS-029 says since when a supply is out, and that it has no data from that day", () => {
    expect(supplyExitNote({ enabled: false, statusEffectiveDate: "2026-07-15" })).toBe(
      "Este punto está de baja desde el 15/07/2026. Desde ese día no tiene datos.",
    );
  });

  it("UI-HIS-029 says nothing for a supply in its community, even with a dated change", () => {
    expect(supplyExitNote({ enabled: true, statusEffectiveDate: "2026-07-15" })).toBeNull();
    expect(supplyExitNote({ enabled: true, statusEffectiveDate: null })).toBeNull();
  });

  it("UI-HIS-029 says nothing for a supply whose exit is not dated", () => {
    expect(supplyExitNote({ enabled: false, statusEffectiveDate: null })).toBeNull();
  });
});
