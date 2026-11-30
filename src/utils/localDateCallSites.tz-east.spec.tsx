import "@testing-library/jest-dom";
import { afterEach, describe, expect, it } from "vitest";
import { cleanup } from "@testing-library/react";
import { expectEastDeviceTimeZone } from "../test/deviceTimeZone";
import { paybackCardText, plantDetailHeaderText, plantRowTexts } from "./localDateCallSites.testUtils";

// Runs in the `app-time-zone-east` Vitest project, as a device in Kiritimati, ahead of Madrid. A local date
// names a day, so no time zone may move it.

afterEach(() => {
  cleanup();
});

describe("a local date shows the day it names, wherever the device is (#461)", () => {
  it("UI-FMT-005 the plant detail header shows the connection date 2026-03-01 as 1 mar 2026", async () => {
    expectEastDeviceTimeZone();
    expect(await plantDetailHeaderText()).toContain("1 mar 2026");
  });

  it("UI-FMT-005 a plant row shows the connection date 2026-03-01 as 1 mar 2026, in both layouts", () => {
    expectEastDeviceTimeZone();
    expect(plantRowTexts()).toEqual(["Conectada el 1 mar 2026", "1 mar 2026"]);
  });

  it("UI-FMT-005 the payback card shows the start date 2026-03-01 as 1 de marzo de 2026", () => {
    expectEastDeviceTimeZone();
    expect(paybackCardText()).toContain("empezó a compartir energía, el 1 de marzo de 2026");
  });
});
