import "@testing-library/jest-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, screen } from "@testing-library/react";
import { renderWithProviders } from "../../test/renderWithProviders";
import { expectDeviceTimeZone } from "../../test/deviceTimeZone";
import { overlayHistorySettled } from "../ResponsiveOverlay/overlayHistory";
import { SharingAgreementGenerateDialog } from "./SharingAgreementGenerateDialog";

// Runs in the `app-time-zone` Vitest project, as a device in New York. At
// 2026-12-31T23:30:00Z it is already 2027 in Madrid, but still 2026 in New York.

afterEach(async () => {
  vi.useRealTimers();
  cleanup();
  await act(() => overlayHistorySettled());
});

describe("the generate dialog prefills Madrid's current year (#461)", () => {
  it("UI-FMT-004 prefills 2027 when Madrid has entered the new year and New York has not", () => {
    expectDeviceTimeZone();
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-31T23:30:00Z"));

    renderWithProviders(
      <SharingAgreementGenerateDialog isOpen generateFile={{ run: vi.fn(), isPending: false }} regulatoryCode="CAU0001" onClose={vi.fn()} />,
    );

    expect(screen.getByLabelText("Año")).toHaveValue(2027);
    expect(screen.getByText("CAU0001_2027.txt")).toBeInTheDocument();
  });
});
