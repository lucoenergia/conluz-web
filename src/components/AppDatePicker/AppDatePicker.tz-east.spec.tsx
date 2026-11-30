import "@testing-library/jest-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectEastDeviceTimeZone } from "../../test/deviceTimeZone";
import { renderPicker, typeDay } from "./AppDatePicker.testUtils";

// Runs in the `app-time-zone-east` Vitest project, as a device in Kiritimati. At 2026-11-16T12:00:00Z it is still 16 November in Madrid,
// but already the 17th in Kiritimati.

afterEach(() => {
  vi.useRealTimers();
});

function atNow() {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-11-16T12:00:00Z"));
}

describe("AppDatePicker limits the future to Madrid's today, wherever the device is (#461)", () => {
  it("UI-FMT-006 accepts Madrid's today, 16/11/2026, while the device is already on the 17th", async () => {
    expectEastDeviceTimeZone();
    atNow();
    const { onChange, onError } = renderPicker(null, { disableFuture: true });

    await typeDay("16/11/2026");

    expect(onChange).toHaveBeenLastCalledWith("2026-11-16");
    expect(onError).toHaveBeenLastCalledWith(null);
  });

  it("UI-FMT-006 refuses Madrid's tomorrow, the device's today, 17/11/2026", async () => {
    expectEastDeviceTimeZone();
    atNow();
    const { onChange, onError } = renderPicker(null, { disableFuture: true });

    await typeDay("17/11/2026");

    expect(onChange).toHaveBeenLastCalledWith("2026-11-17");
    expect(onError).toHaveBeenLastCalledWith("maxDate");
  });

  it("UI-FMT-006 shows a \"YYYY-MM-DD\" value as that day", () => {
    expectEastDeviceTimeZone();
    renderPicker("2026-03-01");

    expect(document.body).toHaveTextContent("01/03/2026");
  });
});
