import { formatKilowatts } from "../../utils/formatKilowatts";
import type { CoefficientInputUnit } from "../../pages/production/sharingAgreementCoefficientEditing";
import { formatCoefficientPercentage } from "../../pages/production/sharingAgreementCoefficientSums";

// The figures SharingAgreementCoefficientTableRow and SharingAgreementCoefficientCard
// both show.

export function formatAssignedEnergy(coefficientValue: number | undefined, nominalPowerKW: number | undefined): string {
  if (coefficientValue === undefined || nominalPowerKW === undefined) return "-";
  return formatKilowatts(coefficientValue * nominalPowerKW);
}

/** "Potencia asignada" in percentage mode; the equivalent percentage in kW mode — always the unit the admin isn't currently typing. */
export function formatOtherUnit(value: number | undefined, unit: CoefficientInputUnit, nominalPowerKW: number | undefined): string {
  if (value === undefined) return "-";
  if (unit === "kw") return formatCoefficientPercentage(value);
  if (nominalPowerKW === undefined) return "-";
  return formatKilowatts(value * nominalPowerKW);
}
