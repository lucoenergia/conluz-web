import "@testing-library/jest-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "../../test/renderWithProviders";
import { expectDeviceTimeZone } from "../../test/deviceTimeZone";
import { buildCoefficient } from "../../test/fixtures";
import { overlayHistorySettled } from "../ResponsiveOverlay/overlayHistory";
import { SharingAgreementPartitionCoefficientResponseApplicationState } from "../../api/models";
import { CorrectCoefficientDateConfirmationModal } from "./CorrectCoefficientDateConfirmationModal";

// Runs in the `app-time-zone` Vitest project, as a device in New York. The
// backend writes a coefficient's validFrom as 00:00 in Madrid, so
// 2026-02-28T23:00:00Z is 1 March there but still 28 February, 18:00, in New
// York.

const { APPLIED } = SharingAgreementPartitionCoefficientResponseApplicationState;
const VALID_FROM = "2026-02-28T23:00:00Z";

const coefficient = (id: string) =>
  buildCoefficient({
    coefficientId: id,
    supply: { id: `s-${id}`, code: `ES003100000000000${id}JN0F`, name: `Casa ${id}` },
    applicationState: APPLIED,
    validFrom: VALID_FROM,
  });

afterEach(async () => {
  cleanup();
  await act(() => overlayHistorySettled());
});

describe("the correction dialog prefills the stored day in Madrid (#461)", () => {
  it("runs as a device in New York", () => {
    expectDeviceTimeZone();
  });

  it("UI-FMT-006 prefills 01/03/2026 for a batch applied from 2026-02-28T23:00:00Z, and confirms 2026-03-01", async () => {
    expectDeviceTimeZone();
    const onConfirm = vi.fn();
    renderWithProviders(
      <CorrectCoefficientDateConfirmationModal
        isOpen
        coefficients={[coefficient("1"), coefficient("2")]}
        isPending={false}
        errorMessages={null}
        onCancel={vi.fn()}
        onConfirm={onConfirm}
      />,
    );

    const field = screen.getByRole("group", { name: "Nueva fecha de aplicación" });
    expect(within(field).getAllByRole("spinbutton").map((section) => section.textContent)).toEqual(["01", "03", "2026"]);

    await userEvent.setup({ delay: null }).click(screen.getByRole("button", { name: "Confirmar y recalcular" }));

    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onConfirm.mock.calls[0][0].format("YYYY-MM-DD")).toBe("2026-03-01");
  });
});
