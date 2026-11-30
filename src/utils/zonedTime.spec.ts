import { afterEach, describe, expect, it, vi } from "vitest";
import { localDateAt, todayInAppTimeZone } from "./zonedTime";

describe("todayInAppTimeZone", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("is Madrid's day, already the next one at 23:30 UTC", () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-11-16T23:30:00Z"));

    expect(todayInAppTimeZone()).toBe("2026-11-17");
  });

  it("is still the same day at 22:30 UTC in summer, when Madrid is two hours ahead", () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-08-01T21:30:00Z"));

    expect(todayInAppTimeZone()).toBe("2026-08-01");
  });
});

describe("localDateAt", () => {
  it("is the Madrid day of a Madrid midnight in winter, the day after the instant's UTC prefix", () => {
    expect(localDateAt("2026-02-28T23:00:00Z")).toBe("2026-03-01");
  });

  it("is the Madrid day of a Madrid midnight in summer, two hours ahead of UTC", () => {
    expect(localDateAt("2026-05-31T22:00:00Z")).toBe("2026-06-01");
  });

  it("is the same day for an instant late in Madrid's day", () => {
    expect(localDateAt("2026-03-01T22:59:59Z")).toBe("2026-03-01");
  });
});
