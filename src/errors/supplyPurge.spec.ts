import { describe, expect, it } from "vitest";
import { supplyPurgeMessage } from "./supplyPurge";

const CUPS = "ES0021000000000000AA";

describe("supplyPurgeMessage", () => {
  it("UI-SUP-040 says nothing when the purge was complete", () => {
    expect(supplyPurgeMessage(CUPS, { outcome: "COMPLETE", failedSources: [] })).toBeUndefined();
  });

  it("UI-SUP-040 names one source in Spanish", () => {
    expect(supplyPurgeMessage(CUPS, { outcome: "PARTIAL", failedSources: ["DATADIS_PRODUCTION"] })).toBe(
      `Se ha eliminado el punto ${CUPS}, pero no se han podido borrar sus datos de producción de Datadis. Contacta con soporte para que los borren.`,
    );
  });

  it("UI-SUP-040 joins several sources with commas and «y»", () => {
    expect(
      supplyPurgeMessage(CUPS, { outcome: "FAILED", failedSources: ["DATADIS_CONSUMPTION", "DATADIS_PRODUCTION", "SHELLY"] }),
    ).toContain("sus datos de consumo de Datadis, producción de Datadis y Shelly.");
  });

  it("UI-SUP-040 still asks for support when a failed purge names no source", () => {
    expect(supplyPurgeMessage(CUPS, { outcome: "FAILED", failedSources: [] })).toBe(
      `Se ha eliminado el punto ${CUPS}, pero no se han podido borrar todos sus datos. Contacta con soporte para que los borren.`,
    );
  });
});
