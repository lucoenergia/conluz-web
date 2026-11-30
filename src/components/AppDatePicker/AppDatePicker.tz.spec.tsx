import "@testing-library/jest-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectDeviceTimeZone } from "../../test/deviceTimeZone";
import { renderPicker, typeDay } from "./AppDatePicker.testUtils";

// Runs in the `app-time-zone` Vitest project, as a device in New York. At 2026-11-16T23:30:00Z it is already 17 November in Madrid,
// but still the 16th in New York.

afterEach(() => {
  vi.useRealTimers();
});

function atNow() {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-11-16T23:30:00Z"));
}

describe("AppDatePicker limits the future to Madrid's today, wherever the device is (#461)", () => {
  it("UI-FMT-006 accepts Madrid's today, 17/11/2026, while the device is still on the 16th", async () => {
    expectDeviceTimeZone();
    atNow();
    const { onChange, onError } = renderPicker(null, { disableFuture: true });

    await typeDay("17/11/2026");

    expect(onChange).toHaveBeenLastCalledWith("2026-11-17");
    expect(onError).toHaveBeenLastCalledWith(null);
  });

  it("UI-FMT-006 refuses Madrid's tomorrow, 18/11/2026", async () => {
    expectDeviceTimeZone();
    atNow();
    const { onChange, onError } = renderPicker(null, { disableFuture: true });

    await typeDay("18/11/2026");

    expect(onChange).toHaveBeenLastCalledWith("2026-11-18");
    expect(onError).toHaveBeenLastCalledWith("maxDate");
  });

  it("UI-FMT-006 shows a \"YYYY-MM-DD\" value as that day", () => {
    expectDeviceTimeZone();
    renderPicker("2026-03-01");

    expect(document.body).toHaveTextContent("01/03/2026");
  });
});
