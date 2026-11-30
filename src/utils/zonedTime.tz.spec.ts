import { afterEach, describe, expect, it, vi } from "vitest";
import { expectDeviceTimeZone } from "../test/deviceTimeZone";
import { localDateAt, todayInAppTimeZone } from "./zonedTime";

// Runs in the `app-time-zone` Vitest project, as a device in New York, behind Madrid.

describe("todayInAppTimeZone is Madrid's calendar date, wherever the device is (#423)", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("runs in the project's device zone", () => {
    expectDeviceTimeZone();
  });

  it("UI-SUP-027 is already tomorrow in Madrid while it is still today in New York", () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    // 00:30 on 15 March in Madrid, 19:30 on 14 March in New York.
    vi.setSystemTime(new Date("2026-03-14T23:30:00Z"));

    expect(todayInAppTimeZone()).toBe("2026-03-15");
  });

  it("UI-SUP-027 crosses a year the same way", () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-31T23:30:00Z"));

    expect(todayInAppTimeZone()).toBe("2027-01-01");
  });
});

describe("localDateAt is the Madrid day of an instant, wherever the device is (#461)", () => {
  it("UI-FMT-006 reads 2026-02-28T23:00:00Z as 1 March, though New York is still on 28 February", () => {
    expectDeviceTimeZone();

    expect(localDateAt("2026-02-28T23:00:00Z")).toBe("2026-03-01");
  });
});
