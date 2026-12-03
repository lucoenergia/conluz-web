import "@testing-library/jest-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "../../test/renderWithProviders";
import { mutation, query } from "../../test/queryState";
import { expectDeviceTimeZone } from "../../test/deviceTimeZone";
import { overlayHistorySettled } from "../../components/ResponsiveOverlay/overlayHistory";
import { buildSupply, buildSupplyCapabilities } from "../../test/fixtures";

// Runs in the `app-time-zone` Vitest project, as a device in New York, behind Madrid.
// The backend refuses a status date after today in Madrid, so the default date
// is Madrid's today, not the device's, and the day after it is refused.

vi.mock(import("./useSupplyInActiveCommunity"), () => ({ useSupplyInActiveCommunity: vi.fn() }));
// Read by the harness's real CommunityProvider; the community is seeded, so it stays unanswered.
vi.mock(import("../../api/users/users"), async (importOriginal) => ({
  ...(await importOriginal()),
  useGetSuppliesByUserId: vi.fn(),
}));
vi.mock(import("../../api/supplies/supplies"), async (importOriginal) => ({
  ...(await importOriginal()),
  useDisableSupply: vi.fn(),
}));

import { useGetSuppliesByUserId } from "../../api/users/users";
import { useDisableSupply } from "../../api/supplies/supplies";
import { useSupplyInActiveCommunity } from "./useSupplyInActiveCommunity";
import { SupplyStatusDialog } from "./SupplyStatusDialog";

afterEach(async () => {
  vi.useRealTimers();
  cleanup();
  await act(() => overlayHistorySettled());
});

describe("SupplyStatusDialog's date is bounded by Madrid's today (#472)", () => {
  it("runs in the project's device zone", () => {
    expectDeviceTimeZone();
  });

  it("UI-SUP-037 defaults to Madrid's date when New York is still on the day before, and refuses the day after it", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    // 00:30 on 15 March in Madrid, 19:30 on 14 March in New York.
    vi.setSystemTime(new Date("2026-03-14T23:30:00Z"));
    const mutateAsync = vi.fn();
    vi.mocked(useDisableSupply).mockReturnValue(mutation.idle({ mutateAsync }));
    vi.mocked(useGetSuppliesByUserId).mockReturnValue(query.disabled());
    vi.mocked(useSupplyInActiveCommunity).mockReturnValue({
      supply: buildSupply({ enabled: true, capabilities: buildSupplyCapabilities({ canEdit: true }) }),
      isLoading: false,
      isNotFound: false,
      error: null,
      refetch: vi.fn(),
    });
    const user = userEvent.setup();

    renderWithProviders(<SupplyStatusDialog supplyId="TEST-SUPPLY-ID" action="disable" onClose={vi.fn()} />);

    const dialog = screen.getByRole("dialog", { name: "Dar de baja el punto de suministro" });
    const day = within(dialog).getByRole("spinbutton", { name: "Dia" });
    expect(day).toHaveTextContent("15");
    expect(within(dialog).getByRole("spinbutton", { name: "Mes" })).toHaveTextContent("03");
    expect(within(dialog).queryByText("La fecha no puede ser posterior a hoy.")).not.toBeInTheDocument();

    await user.click(day);
    await user.keyboard("16");

    expect(within(dialog).getByText("La fecha no puede ser posterior a hoy.")).toBeVisible();
    const submit = within(dialog).getByRole("button", { name: "Dar de baja" });
    expect(submit).toBeDisabled();
    await user.click(submit);
    expect(mutateAsync).not.toHaveBeenCalled();
  });
});
