import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, vi } from "vitest";
import type { ReactElement } from "react";
import { Route, Routes } from "react-router";
import { renderWithProviders } from "../../test/renderWithProviders";
import { query } from "../../test/queryState";
/* eslint-disable no-restricted-imports -- test helper: these hooks are imported
   only to set the mocked hooks' results, never called. */
import { useGetPlantById, type getPlantById } from "../../api/plants/plants";
import {
  useGetSharingAgreementById,
  useGetSharingAgreementObservation,
  useGetSharingAgreementPartitionCoefficients,
  type getSharingAgreementById,
  type getSharingAgreementObservation,
  type getSharingAgreementPartitionCoefficients,
} from "../../api/sharing-agreements/sharing-agreements";
/* eslint-enable no-restricted-imports */
import {
  SharingAgreementPartitionCoefficientResponseApplicationState,
  SharingAgreementResponseStatus,
  type SharingAgreementPartitionCoefficientResponse,
} from "../../api/models";
import {
  buildCoefficient,
  buildPlant,
  buildPlantCapabilities,
  buildSharingAgreement,
  buildSharingAgreementCapabilities,
  buildSharingAgreementObservation,
} from "../../test/fixtures";
import { ApplyCoefficientDateConfirmationModal } from "../../components/Modals/ApplyCoefficientDateConfirmationModal";
import { CorrectCoefficientDateConfirmationModal } from "../../components/Modals/CorrectCoefficientDateConfirmationModal";
import { CloseCoefficientConfirmationModal } from "../../components/Modals/CloseCoefficientConfirmationModal";
import { ApplicationDatesPage } from "./applicationDates/ApplicationDatesPage";

/**
 * The coefficient date fields, driven as an admin types a day into them, for
 * the specs proving that "today" is Madrid's wherever the device is (#461).
 * The application dates page's API hooks must be mocked by the spec that
 * renders it (`vi.mock` is hoisted per spec file): this module sets the
 * reads' results, and the spec's factory leaves both mutations idle.
 */

const { PENDING, APPLIED } = SharingAgreementPartitionCoefficientResponseApplicationState;

const coefficient = (applicationState: SharingAgreementPartitionCoefficientResponse["applicationState"]) =>
  buildCoefficient({
    coefficientId: "c1",
    supply: { id: "s1", code: "ES0031000000000001JN0F", name: "Casa Norte" },
    applicationState,
    validFrom: applicationState === APPLIED ? "2026-01-14T23:00:00Z" : null,
  });

/** "17/11/2026" typed into the date field named by its group. */
export async function typeDay(group: HTMLElement, day: string) {
  const [dd, mm, yyyy] = day.split("/");
  const user = userEvent.setup({ delay: null });
  await user.click(within(group).getByRole("spinbutton", { name: "Dia" }));
  await user.keyboard(dd);
  await user.keyboard(mm);
  await user.keyboard(yyyy);
}

type Dialog = { render: (onConfirm: (date: unknown) => void) => ReactElement; field: string; confirm: string };

export const COEFFICIENT_DATE_DIALOGS: Array<[string, Dialog]> = [
  [
    "the activation dialog",
    {
      render: (onConfirm) => (
        <ApplyCoefficientDateConfirmationModal isOpen coefficients={[coefficient(PENDING)]} isPending={false} errorMessages={null} onCancel={vi.fn()} onConfirm={onConfirm} />
      ),
      field: "Fecha de aplicación",
      confirm: "Registrar fecha",
    },
  ],
  [
    "the correction dialog",
    {
      render: (onConfirm) => (
        <CorrectCoefficientDateConfirmationModal isOpen coefficients={[coefficient(APPLIED)]} isPending={false} errorMessages={null} onCancel={vi.fn()} onConfirm={onConfirm} />
      ),
      field: "Nueva fecha de aplicación",
      confirm: "Confirmar y recalcular",
    },
  ],
  [
    "the close dialog",
    {
      render: (onConfirm) => (
        <CloseCoefficientConfirmationModal isOpen coefficients={[coefficient(APPLIED)]} isPending={false} errorMessages={null} onCancel={vi.fn()} onConfirm={onConfirm} />
      ),
      field: "Fecha de cierre",
      confirm: "Cerrar (baja)",
    },
  ],
];

/** Types `day` into a coefficient date dialog, and says whether it can be confirmed. */
export async function dialogAccepts(dialog: Dialog, day: string): Promise<boolean> {
  renderWithProviders(dialog.render(vi.fn()));
  await typeDay(screen.getByRole("group", { name: dialog.field }), day);
  const confirm = screen.getByRole("button", { name: dialog.confirm });
  const accepted = !(confirm as HTMLButtonElement).disabled;
  if (!accepted) expect(screen.getByText("La fecha no puede ser futura ni inválida")).toBeVisible();
  return accepted;
}

const PLANT_ID = "plant-a";
const AGREEMENT_ID = "revised";

/** Types `day` into the application dates flow's only row, and says whether its preview can be asked for. */
export async function applicationDatesFlowAccepts(day: string): Promise<boolean> {
  vi.mocked(useGetPlantById).mockReturnValue(
    query.success<typeof getPlantById>(
      buildPlant({
        id: PLANT_ID,
        community: { id: "community-a" },
        capabilities: buildPlantCapabilities({ canRead: true, canListSharingAgreements: true }),
      }),
    ),
  );
  vi.mocked(useGetSharingAgreementById).mockReturnValue(
    query.success<typeof getSharingAgreementById>(
      buildSharingAgreement({
        id: AGREEMENT_ID,
        plantId: PLANT_ID,
        status: SharingAgreementResponseStatus.PUBLISHED,
        capabilities: buildSharingAgreementCapabilities({ canRead: true, canManage: true }),
      }),
    ),
  );
  vi.mocked(useGetSharingAgreementPartitionCoefficients).mockReturnValue(
    query.success<typeof getSharingAgreementPartitionCoefficients>([coefficient(PENDING)]),
  );
  vi.mocked(useGetSharingAgreementObservation).mockReturnValue(
    query.success<typeof getSharingAgreementObservation>(buildSharingAgreementObservation()),
  );
  vi.spyOn(window, "scrollTo").mockImplementation(() => {});

  const path = `/plants/${PLANT_ID}/sharing-agreements/${AGREEMENT_ID}/application-dates`;
  renderWithProviders(
    <Routes>
      <Route path="/plants/:plantId/sharing-agreements/:sharingAgreementId/application-dates" element={<ApplicationDatesPage />} />
    </Routes>,
    { route: path, activeCommunityId: "community-a" },
  );
  await typeDay(screen.getByRole("group", { name: "Nueva fecha de inicio de Casa Norte" }), day);
  return !(screen.getByRole("button", { name: "Ver vista previa" }) as HTMLButtonElement).disabled;
}
