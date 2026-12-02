import "@testing-library/jest-dom";
import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from "vitest";
import { act, cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "../../test/renderWithProviders";
import { mutation, query } from "../../test/queryState";
import { apiError } from "../../test/apiError";
import { overlayHistorySettled } from "../../components/ResponsiveOverlay/overlayHistory";
import { buildSupply, buildSupplyCapabilities } from "../../test/fixtures";
import type { RestErrorDetail, RestErrorDetailCode, SupplyResponse } from "../../api/models";
import type { SupplyStatusAction } from "../../utils/supplyStatus";

const COMMUNITY_ID = "c1";
const SUPPLY_ID = "supply-1";
const SERVER_MESSAGE = "TEST-SERVER-MESSAGE";
const mockSuccessDispatch = vi.fn();
const onClose = vi.fn();

vi.mock(import("../../context/success.context"), async (importOriginal) => ({
  ...(await importOriginal()),
  useSuccessDispatch: () => mockSuccessDispatch,
}));
vi.mock(import("./useSupplyInActiveCommunity"), () => ({ useSupplyInActiveCommunity: vi.fn() }));
// Read by the harness's real CommunityProvider; the community is seeded, so it stays unanswered.
vi.mock(import("../../api/users/users"), async (importOriginal) => ({
  ...(await importOriginal()),
  useGetSuppliesByUserId: vi.fn(),
}));
// Mutations stubbed to assert their arguments; the spread keeps the query-key
// getters the actions layer invalidates with.
vi.mock(import("../../api/supplies/supplies"), async (importOriginal) => ({
  ...(await importOriginal()),
  useDisableSupply: vi.fn(),
  useEnableSupply: vi.fn(),
  useCorrectSupplyStatusDate: vi.fn(),
}));

import { useGetSuppliesByUserId } from "../../api/users/users";
import {
  getGetAllSuppliesQueryKey,
  getGetSupplyQueryKey,
  useCorrectSupplyStatusDate,
  useDisableSupply,
  useEnableSupply,
} from "../../api/supplies/supplies";
import { useSupplyInActiveCommunity } from "./useSupplyInActiveCommunity";
import { SupplyStatusDialog } from "./SupplyStatusDialog";

/** An enabled supply an admin may change, named, so its name and CUPS differ. */
const supplyWith = (overrides: Partial<SupplyResponse> = {}) =>
  buildSupply({
    id: SUPPLY_ID,
    code: "ES0021000000000000AA",
    name: "Casa de Ana",
    enabled: true,
    statusEffectiveDate: null,
    community: { id: COMMUNITY_ID, name: "Sol Común" },
    user: { id: "owner-1" },
    capabilities: buildSupplyCapabilities({ canRead: true, canEdit: true }),
    ...overrides,
  });

const DISABLED = { enabled: false, statusEffectiveDate: "2026-02-10" } as const;

let disableAsync: Mock;
let enableAsync: Mock;
let correctAsync: Mock;

function setup(action: SupplyStatusAction, supply: SupplyResponse = supplyWith()) {
  vi.mocked(useSupplyInActiveCommunity).mockReturnValue({
    supply,
    isLoading: false,
    isNotFound: false,
    error: null,
    refetch: vi.fn(),
  });
  return renderWithProviders(<SupplyStatusDialog supplyId={SUPPLY_ID} action={action} onClose={onClose} />, {
    activeCommunityId: COMMUNITY_ID,
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers({ toFake: ["Date"] });
  // Noon in Madrid on 14 March 2026.
  vi.setSystemTime(new Date("2026-03-14T11:00:00Z"));
  disableAsync = vi.fn().mockResolvedValue(supplyWith({ enabled: false, statusEffectiveDate: "2026-03-14" }));
  enableAsync = vi.fn().mockResolvedValue(supplyWith({ enabled: true, statusEffectiveDate: "2026-03-14" }));
  correctAsync = vi.fn().mockResolvedValue(supplyWith({ enabled: false, statusEffectiveDate: "2026-02-01" }));
  vi.mocked(useDisableSupply).mockReturnValue(mutation.idle({ mutateAsync: disableAsync }));
  vi.mocked(useEnableSupply).mockReturnValue(mutation.idle({ mutateAsync: enableAsync }));
  vi.mocked(useCorrectSupplyStatusDate).mockReturnValue(mutation.idle({ mutateAsync: correctAsync }));
  vi.mocked(useGetSuppliesByUserId).mockReturnValue(query.disabled());
});

afterEach(async () => {
  vi.useRealTimers();
  // An overlay left open gives its history entry back on unmount: let that
  // back land before the next test reads the history.
  cleanup();
  await act(() => overlayHistorySettled());
});

const dialog = (name: string | RegExp) => screen.getByRole("dialog", { name });
const section = (scope: HTMLElement, name: "Dia" | "Mes" | "Año") => within(scope).getByRole("spinbutton", { name });

async function typeDate(user: ReturnType<typeof userEvent.setup>, scope: HTMLElement, day: string, month: string, year: string) {
  await user.click(section(scope, "Dia"));
  await user.keyboard(day);
  await user.keyboard(month);
  await user.keyboard(year);
}

const refusal = (code: RestErrorDetailCode, params?: RestErrorDetail["params"], status = 409) =>
  apiError(status, { code, message: SERVER_MESSAGE, params });

describe("SupplyStatusDialog", () => {
  describe("Dar de baja", () => {
    const TITLE = "Dar de baja el punto de suministro";
    const submit = () => within(dialog(TITLE)).getByRole("button", { name: "Dar de baja" });

    it("UI-SUP-037 opens the shared overlay, naming the supply and its CUPS, with the date field and the consequences", () => {
      setup("disable");

      const overlay = dialog(TITLE);
      expect(within(overlay).getByText("Casa de Ana · ES0021000000000000AA")).toBeInTheDocument();
      expect(within(overlay).getByRole("group", { name: /^Fecha de baja \(primer día fuera de la comunidad\)/ })).toBeInTheDocument();
      // Neutral text: nothing has gone wrong, so neither a note nor an alert.
      const items = within(overlay).getAllByRole("listitem").map((item) => item.textContent);
      expect(items).toEqual([
        "Desde esa fecha, el punto deja de contar en las cifras del miembro y de la comunidad. Hasta ese día sigue contando, también en el ahorro y la amortización.",
        "No se borra ningún dato, y puedes reactivarlo cuando quieras.",
        "Si el punto tiene un coeficiente mayor que 0 en un acuerdo de reparto, primero hay que sacarlo del reparto con un nuevo acuerdo.",
      ]);
      expect(within(overlay).queryByRole("alert")).not.toBeInTheDocument();
      expect(within(overlay).queryByRole("note")).not.toBeInTheDocument();
    });

    it("UI-SUP-037 names a supply with no name or address by its CUPS alone", () => {
      setup("disable", supplyWith({ name: null, address: "" }));

      expect(within(dialog(TITLE)).getByText("ES0021000000000000AA")).toBeInTheDocument();
    });

    it("UI-SUP-037 defaults to today in the app's time zone", () => {
      setup("disable");

      expect(section(dialog(TITLE), "Dia")).toHaveTextContent("14");
      expect(section(dialog(TITLE), "Mes")).toHaveTextContent("03");
      expect(section(dialog(TITLE), "Año")).toHaveTextContent("2026");
    });

    it("UI-SUP-037 says a later day on the field, and sends nothing", async () => {
      const user = userEvent.setup();
      setup("disable");

      await typeDate(user, dialog(TITLE), "15", "03", "2026");

      expect(within(dialog(TITLE)).getByText("La fecha no puede ser posterior a hoy.")).toBeVisible();
      expect(submit()).toBeDisabled();
      await user.click(submit());
      expect(disableAsync).not.toHaveBeenCalled();
    });

    it("UI-SUP-037 says an empty date on the field, and sends nothing", async () => {
      const user = userEvent.setup();
      setup("disable");

      await user.click(section(dialog(TITLE), "Dia"));
      await user.keyboard("{Backspace}");

      expect(within(dialog(TITLE)).getByText("Indica una fecha válida.")).toBeVisible();
      expect(submit()).toBeDisabled();
    });

    it("UI-SUP-038 sends the date once, closes, and names the supply and the date", async () => {
      const user = userEvent.setup();
      setup("disable");

      await typeDate(user, dialog(TITLE), "01", "03", "2026");
      await user.click(submit());

      await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
      expect(disableAsync).toHaveBeenCalledExactlyOnceWith({ supplyId: SUPPLY_ID, data: { effectiveDate: "2026-03-01" } });
      expect(mockSuccessDispatch).toHaveBeenCalledWith("Has dado de baja el punto «Casa de Ana» desde el 01/03/2026.");
    });
  });

  describe("Reactivar", () => {
    const TITLE = "Reactivar el punto de suministro";

    it("UI-SUP-037 opens with its own field and consequences, and today's date", () => {
      setup("enable", supplyWith(DISABLED));

      const overlay = dialog(TITLE);
      expect(within(overlay).getByRole("group", { name: /^Fecha de reactivación/ })).toBeInTheDocument();
      expect(
        within(overlay).getByText(
          "Desde esa fecha, el punto vuelve a contar en las cifras. El tiempo que estuvo de baja sigue sin contar.",
        ),
      ).toBeInTheDocument();
      expect(section(overlay, "Dia")).toHaveTextContent("14");
    });

    it("UI-SUP-038 sends the date, closes, and names the supply and the date", async () => {
      const user = userEvent.setup();
      setup("enable", supplyWith(DISABLED));

      await user.click(within(dialog(TITLE)).getByRole("button", { name: "Reactivar" }));

      await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
      expect(enableAsync).toHaveBeenCalledExactlyOnceWith({ supplyId: SUPPLY_ID, data: { effectiveDate: "2026-03-14" } });
      expect(mockSuccessDispatch).toHaveBeenCalledWith("Has reactivado el punto «Casa de Ana» desde el 14/03/2026.");
    });
  });

  describe("the correction", () => {
    it("UI-SUP-037 corrects the date of the baja of a disabled supply, starting from that date", () => {
      setup("correct", supplyWith(DISABLED));

      const overlay = dialog("Corregir la fecha de baja");
      expect(within(overlay).getByRole("group", { name: /^Fecha de baja/ })).toBeInTheDocument();
      expect(section(overlay, "Dia")).toHaveTextContent("10");
      expect(section(overlay, "Mes")).toHaveTextContent("02");
      expect(
        within(overlay).getByText(
          "Solo se puede corregir el último cambio de estado del punto. Las cifras se recalculan con la nueva fecha.",
        ),
      ).toBeInTheDocument();
    });

    it("UI-SUP-037 corrects the date of the reactivation of an enabled supply", () => {
      setup("correct", supplyWith({ enabled: true, statusEffectiveDate: "2026-02-10" }));

      const overlay = dialog("Corregir la fecha de reactivación");
      expect(within(overlay).getByRole("group", { name: /^Fecha de reactivación/ })).toBeInTheDocument();
    });

    it("UI-SUP-038 sends the corrected date to the correction, closes, and names the supply and the date", async () => {
      const user = userEvent.setup();
      setup("correct", supplyWith(DISABLED));
      const overlay = dialog("Corregir la fecha de baja");

      await typeDate(user, overlay, "01", "02", "2026");
      await user.click(within(overlay).getByRole("button", { name: "Corregir fecha" }));

      await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
      expect(correctAsync).toHaveBeenCalledExactlyOnceWith({ supplyId: SUPPLY_ID, data: { effectiveDate: "2026-02-01" } });
      expect(disableAsync).not.toHaveBeenCalled();
      expect(mockSuccessDispatch).toHaveBeenCalledWith("Has corregido la fecha del punto «Casa de Ana» al 01/02/2026.");
    });
  });

  describe("a refused status change", () => {
    const TITLE = "Dar de baja el punto de suministro";
    const submit = () => within(dialog(TITLE)).getByRole("button", { name: "Dar de baja" });

    it.each<[RestErrorDetailCode, number, string]>([
      ["SUPPLY_STATUS_DATE_IN_FUTURE", 400, "La fecha no puede ser posterior a hoy."],
      [
        "SUPPLY_STATUS_DATE_BEFORE_PREVIOUS",
        409,
        "La fecha no puede ser anterior a la del cambio de estado anterior del punto.",
      ],
    ])("UI-SUP-039 shows %s on the date, keeps the overlay open with the date, and focuses it", async (code, status, message) => {
      disableAsync.mockRejectedValue(refusal(code, undefined, status));
      const user = userEvent.setup();
      setup("disable");
      await typeDate(user, dialog(TITLE), "01", "03", "2026");

      await user.click(submit());

      const helper = await within(dialog(TITLE)).findByText(message);
      expect(helper.closest(".MuiFormControl-root")).toContainElement(section(dialog(TITLE), "Dia"));
      await waitFor(() => expect(section(dialog(TITLE), "Dia")).toHaveFocus());
      expect(section(dialog(TITLE), "Dia")).toHaveTextContent("01");
      expect(onClose).not.toHaveBeenCalled();
    });

    it.each<[string, RestErrorDetail["params"], string]>([
      [
        "a closed coefficient",
        { sharingAgreementId: "a-1", validFrom: "2025-01-01", validTo: "2026-06-30" },
        "El punto tiene un coeficiente mayor que 0 en un acuerdo de reparto entre el 01/01/2025 y el 30/06/2026. Sácalo del reparto con un nuevo acuerdo, o elige una fecha posterior al fin de ese coeficiente.",
      ],
      [
        "an open coefficient",
        { sharingAgreementId: "a-1", validFrom: "2025-01-01", validTo: null as unknown as string },
        "El punto tiene un coeficiente mayor que 0 en un acuerdo de reparto desde el 01/01/2025, sin fecha de fin. Sácalo del reparto con un nuevo acuerdo, o elige una fecha posterior al fin de ese coeficiente.",
      ],
    ])(
      "UI-SUP-039 shows the overlap with %s above the submit, with its period, and keeps the overlay open",
      async (_, params, message) => {
        disableAsync.mockRejectedValue(refusal("SUPPLY_OUT_PERIOD_OVERLAPS_PARTITION_COEFFICIENT", params));
        const user = userEvent.setup();
        setup("disable");

        await user.click(submit());

        const alert = await within(dialog(TITLE)).findByRole("alert");
        expect(alert).toHaveTextContent(message);
        // Visible text in the overlay, before the submit.
        expect(alert.compareDocumentPosition(submit()) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
        expect(onClose).not.toHaveBeenCalled();
        expect(section(dialog(TITLE), "Dia")).toHaveTextContent("14");
      },
    );

    it("UI-SUP-039 says a plant's own supply must have its plant moved or deleted first", async () => {
      disableAsync.mockRejectedValue(refusal("SUPPLY_HAS_PLANTS"));
      const user = userEvent.setup();
      setup("disable");

      await user.click(submit());

      expect(await within(dialog(TITLE)).findByRole("alert")).toHaveTextContent(
        "Es el punto de suministro de una planta, así que no se puede dar de baja. Mueve la planta a otro punto o elimínala antes.",
      );
      expect(onClose).not.toHaveBeenCalled();
    });

    it.each<[SupplyStatusAction, RestErrorDetailCode, Partial<SupplyResponse>, string, string]>([
      ["disable", "SUPPLY_ALREADY_DISABLED", {}, "Dar de baja", "Este punto ya está dado de baja."],
      ["enable", "SUPPLY_ALREADY_ENABLED", DISABLED, "Reactivar", "Este punto ya está activo."],
      [
        "correct",
        "SUPPLY_STATUS_CHANGE_NOT_FOUND",
        DISABLED,
        "Corregir fecha",
        "Este punto no tiene ningún cambio de estado que corregir.",
      ],
    ])(
      "UI-SUP-039 %s refused with %s says so, keeps the overlay open and refreshes the supply",
      async (action, code, state, button, message) => {
        const failing = { disable: disableAsync, enable: enableAsync, correct: correctAsync }[action];
        failing.mockRejectedValue(refusal(code));
        const user = userEvent.setup();
        const { queryClient } = setup(action, supplyWith(state));
        const invalidateQueries = vi.spyOn(queryClient, "invalidateQueries");

        await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: button }));

        expect(await within(screen.getByRole("dialog")).findByRole("alert")).toHaveTextContent(message);
        expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: getGetSupplyQueryKey(SUPPLY_ID) });
        expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: getGetAllSuppliesQueryKey(COMMUNITY_ID) });
        expect(onClose).not.toHaveBeenCalled();
      },
    );

    it("UI-SUP-039 words any other refusal in its own text, never the server's", async () => {
      disableAsync.mockRejectedValue(apiError(500, { message: SERVER_MESSAGE }));
      const user = userEvent.setup();
      setup("disable");

      await user.click(submit());

      const alert = await within(dialog(TITLE)).findByRole("alert");
      expect(alert).toHaveTextContent("No se ha podido cambiar el estado del punto de suministro. Inténtalo de nuevo.");
      expect(alert).not.toHaveTextContent(SERVER_MESSAGE);
      expect(onClose).not.toHaveBeenCalled();
    });
  });

  it("UI-OVL-002 sends once and locks the overlay while the change is in flight", async () => {
    let settle: (value: SupplyResponse) => void = () => {};
    disableAsync.mockReturnValue(new Promise<SupplyResponse>((resolve) => (settle = resolve)));
    const user = userEvent.setup();
    setup("disable");
    const overlay = dialog("Dar de baja el punto de suministro");

    await user.click(within(overlay).getByRole("button", { name: "Dar de baja" }));

    expect(within(overlay).getByRole("button", { name: "Dando de baja..." })).toBeDisabled();
    expect(within(overlay).getByRole("button", { name: "Cancelar" })).toBeDisabled();
    expect(section(overlay, "Dia")).toHaveAttribute("aria-readonly", "true");
    await user.keyboard("{Escape}");
    expect(overlay).toBeInTheDocument();
    expect(disableAsync).toHaveBeenCalledTimes(1);

    await act(async () => settle(supplyWith({ enabled: false })));
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
  });
});
