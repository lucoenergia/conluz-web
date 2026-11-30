import "@testing-library/jest-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup } from "@testing-library/react";
import dayjs from "dayjs";
import { expectEastDeviceTimeZone } from "../../test/deviceTimeZone";
import { mutation } from "../../test/queryState";
import { overlayHistorySettled } from "../../components/ResponsiveOverlay/overlayHistory";
import { isCoefficientDateValid } from "./coefficientDateValidation";
import { applicationDatesFlowAccepts, COEFFICIENT_DATE_DIALOGS, dialogAccepts } from "./coefficientToday.testUtils";

// Runs in the `app-time-zone-east` Vitest project, as a device in Kiritimati. At
// 2026-11-16T12:00:00Z it is still 16 November in Madrid, where the backend
// decides "today", but already the 17th in Kiritimati.

vi.mock(import("../../api/plants/plants"), async (importOriginal) => ({
  ...(await importOriginal()),
  useGetPlantById: vi.fn(),
}));
vi.mock(import("../../api/sharing-agreements/sharing-agreements"), async (importOriginal) => ({
  ...(await importOriginal()),
  useGetSharingAgreementById: vi.fn(),
  useGetSharingAgreementPartitionCoefficients: vi.fn(),
  useGetSharingAgreementObservation: vi.fn(),
  usePreviewPartitionCoefficientDates: vi.fn(),
  useSetPartitionCoefficientDates: vi.fn(),
}));

import { usePreviewPartitionCoefficientDates, useSetPartitionCoefficientDates } from "../../api/sharing-agreements/sharing-agreements";

const NOW = new Date("2026-11-16T12:00:00Z");

beforeEach(() => {
  // Idle: nothing here asks for a preview or saves.
  vi.mocked(usePreviewPartitionCoefficientDates).mockReturnValue(mutation.idle({ mutateAsync: vi.fn() }));
  vi.mocked(useSetPartitionCoefficientDates).mockReturnValue(mutation.idle({ mutateAsync: vi.fn() }));
});

function atNow() {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(NOW);
}

afterEach(async () => {
  vi.useRealTimers();
  cleanup();
  await act(() => overlayHistorySettled());
});

describe("a coefficient date is limited to Madrid's today, as a device ahead of Madrid (#461)", () => {
  it("runs as a device in Kiritimati", () => {
    expectEastDeviceTimeZone();
  });

  describe.each(COEFFICIENT_DATE_DIALOGS)("%s", (_, dialog) => {
    it("UI-FMT-006 accepts Madrid's today, 16/11/2026, while the device is already on the 17th", async () => {
      expectEastDeviceTimeZone();
      atNow();
      expect(await dialogAccepts(dialog, "16/11/2026")).toBe(true);
    });

    it("UI-FMT-006 refuses Madrid's tomorrow, 17/11/2026, the device's today", async () => {
      expectEastDeviceTimeZone();
      atNow();
      expect(await dialogAccepts(dialog, "17/11/2026")).toBe(false);
    });
  });

  describe("the application dates flow", () => {
    it("UI-FMT-006 accepts Madrid's today, 16/11/2026, while the device is already on the 17th", async () => {
      expectEastDeviceTimeZone();
      atNow();
      expect(await applicationDatesFlowAccepts("16/11/2026")).toBe(true);
    });

    it("UI-FMT-006 refuses Madrid's tomorrow, 17/11/2026, the device's today", async () => {
      expectEastDeviceTimeZone();
      atNow();
      expect(await applicationDatesFlowAccepts("17/11/2026")).toBe(false);
    });
  });

  describe("isCoefficientDateValid", () => {
    it("UI-FMT-004 accepts Madrid's today and refuses Madrid's tomorrow", () => {
      expectEastDeviceTimeZone();
      atNow();
      expect(isCoefficientDateValid(dayjs("2026-11-16"), null)).toBe(true);
      expect(isCoefficientDateValid(dayjs("2026-11-17"), null)).toBe(false);
    });
  });
});
