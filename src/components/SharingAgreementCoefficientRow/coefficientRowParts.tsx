// The props and the parts SharingAgreementCoefficientTableRow and
// SharingAgreementCoefficientCard share.
import type { MouseEvent, ReactNode } from "react";
import { Box, Chip, IconButton, InputAdornment, Skeleton, TextField, Tooltip, Typography } from "@mui/material";
import UndoOutlinedIcon from "@mui/icons-material/UndoOutlined";
import { colors } from "../../theme/tokens";
import { formatDecimalForInput } from "../../utils/parseDecimalInput";
import {
  MAX_PERCENTAGE_DECIMALS,
  isValidCoefficientValue,
  parsePercentageInput,
  type CoefficientInputUnit,
} from "../../pages/production/sharingAgreementCoefficientEditing";
import {
  formatInForceCoefficientLine,
  formatInForcePowerLine,
  type RowComparisonView,
} from "../../pages/production/sharingAgreementComparison";
import type { SharingAgreementPartitionCoefficientResponse } from "../../api/models";

export interface SharingAgreementCoefficientRowProps {
  coefficient: SharingAgreementPartitionCoefficientResponse;
  nominalPowerKW: number | undefined;
  /** When set, the coefficient cell becomes an editable input with a remove action. */
  isEditing?: boolean;
  /** Unit the editable input is currently expressed in. Required when `isEditing`. */
  inputUnit?: CoefficientInputUnit;
  coefficientInput?: string;
  /** The row's resolved canonical value — already parsed by the container, never re-derived here. */
  editedValue?: number;
  onCoefficientChange?: (value: string) => void;
  onRemove?: () => void;
  /**
   * Restores this row's coefficient to what it was when the editing session
   * opened. Passed ONLY for a row that currently differs from that value — the
   * container decides via `isRowRevertable`, so the control's presence is
   * itself the statement that the row was changed. Never passed for a row
   * added during the session: there is no initial value to go back to.
   */
  onRevert?: () => void;
  /** Whether the applicationState/endState cells render. Defaults to true; the container hides them for a clean DRAFT. */
  showStateColumns?: boolean;
  /** A DRAFT row has no pending caption; a sealed one names the coefficient in force meanwhile. */
  isDraft?: boolean;
  /**
   * What this row's draft value is compared against, resolved by the
   * container. Absent when there is no comparison to make: on a published or
   * superseded agreement the row's own value *is* the one in force, and a
   * plant's first agreement has nothing in force at all.
   */
  comparison?: RowComparisonView;
  /** Whether the batch-activation checkbox column/slot renders at all (the desktop table needs a matching header cell). */
  showSelectionColumn?: boolean;
  selected?: boolean;
  /** Present only when the row has at least one available action and selection is offered — its mere presence doesn't render a checkbox, `getAvailableCoefficientActions` still gates that. */
  onToggleSelected?: () => void;
  /** Whether the lifecycle-actions ⋯ column/slot renders at all — the container only mounts it when at least one visible row has an action. */
  showActionsColumn?: boolean;
  /**
   * Whether the menu carries "Ver histórico". Unlike the lifecycle actions it
   * is available on every saved row in every status, so it is what puts a ⋯
   * button on a DRAFT row, which previously had none.
   */
  showHistoryAction?: boolean;
  /** Opens the row-actions menu for this coefficient. The button itself only renders when `getAvailableCoefficientActions` returns something — never a disabled button. */
  onOpenActionsMenu?: (event: MouseEvent<HTMLElement>, coefficient: SharingAgreementPartitionCoefficientResponse) => void;
  /** True while any coefficient lifecycle mutation (any row's, or the batch bar's) is pending — freezes every row's menu button so a second action can't fire against data the in-flight one hasn't refreshed yet. */
  actionsDisabled?: boolean;
}

function getCoefficientInputErrorMessage(
  raw: string,
  unit: CoefficientInputUnit,
  nominalPowerKW: number | undefined,
): string {
  if (unit === "percentage") {
    // Six coefficient decimals are four in percent, and the surplus digits reach
    // the distributor. Say so rather than rounding them away in silence.
    const parsed = parsePercentageInput(raw);
    return !parsed.ok && parsed.reason === "TOO_MANY_DECIMALS"
      ? `Como máximo ${MAX_PERCENTAGE_DECIMALS} decimales`
      : "Introduce un valor entre 0 y 100 %";
  }
  if (nominalPowerKW === undefined || nominalPowerKW <= 0) return "Introduce un valor válido";
  return `Introduce un valor entre 0 y ${formatDecimalForInput(nominalPowerKW)} kW`;
}

/**
 * The secondary "Vigente" lines. Neutral secondary text whatever the sign of
 * the change: a coefficient going down is a decision, not a failure, and the
 * alert colours are kept for failures.
 */
function ComparisonCaption({ children }: { children: ReactNode }) {
  return (
    <Typography variant="caption" sx={{ color: colors.text.secondary, display: "block", fontVariantNumeric: "tabular-nums" }}>
      {children}
    </Typography>
  );
}

/** Under the coefficient: what is in force and how the draft moves it, or that nothing is. */
export function CoefficientComparisonLine({ comparison, draftValue }: { comparison: RowComparisonView | undefined; draftValue: number | undefined }) {
  if (comparison?.kind === "new") return <ComparisonCaption>Sin coeficiente vigente</ComparisonCaption>;
  if (comparison?.kind !== "inForce") return null;
  return <ComparisonCaption>{formatInForceCoefficientLine(comparison.coefficient, draftValue)}</ComparisonCaption>;
}

/**
 * Under the assigned power: the power in force, with no delta. The in-force
 * value uses its own agreement's nominal power, which may differ from the
 * draft's, so a kW difference would mix two causes. Holds the line's height
 * with a skeleton while that agreement loads.
 */
export function PowerComparisonLine({ comparison }: { comparison: RowComparisonView | undefined }) {
  if (comparison?.kind !== "inForce") return null;
  const line = formatInForcePowerLine(comparison.coefficient, comparison.power);
  return (
    <ComparisonCaption>
      {line ?? <Skeleton variant="text" aria-label="Cargando potencia vigente" sx={{ display: "inline-block", width: 72 }} />}
    </ComparisonCaption>
  );
}

/** Marks a supply the draft brings into the distribution. Neutral: joining is not a warning. */
export function NewSupplyBadge() {
  return <Chip label="Nuevo" size="small" variant="outlined" sx={{ flexShrink: 0 }} />;
}

/**
 * Footprint of a `size="small"` IconButton (20px icon + 5px padding either
 * side). The revert slot is reserved at this width on every editing row,
 * whether or not the control is showing.
 *
 * Without the reservation the actions column widens the moment any row is
 * modified, which takes the width back out of the state columns: their text
 * wraps onto more lines and the WHOLE table grows taller — 117px on a six-row
 * set, proportionally worse on the 29-row ones this editor routinely handles.
 * Editing one field must not make the rest of the table jump.
 *
 * Same reasoning, and the same minimum-rather-than-fixed treatment, as
 * SELECTION_SLOT_WIDTH in SharingAgreementCoefficientCard.tsx.
 */
const REVERT_SLOT_WIDTH = 30;

/**
 * The per-row way back from a lossy edit.
 *
 * Icon-only: the editing row already carries a "Quitar" icon button, and on a
 * 390px card list a labelled button would cost a line per row across a set
 * that routinely runs to 29 supplies. UndoOutlinedIcon is the glyph this app
 * already uses for reverting (the revert-to-draft confirmation). The tooltip
 * is for pointers only — the accessible name carries the meaning on its own,
 * and names the supply so it stays unambiguous among 29 identical-looking
 * buttons.
 */
export function RevertCoefficientSlot({ onRevert, supplyLabel }: { onRevert?: () => void; supplyLabel: string }) {
  return (
    <Box sx={{ minWidth: REVERT_SLOT_WIDTH, display: "flex", justifyContent: "center", flexShrink: 0 }}>
      {onRevert && (
        <Tooltip title="Restaurar valor inicial">
          <IconButton size="small" onClick={onRevert} aria-label={`Restaurar valor inicial de ${supplyLabel}`}>
            <UndoOutlinedIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      )}
    </Box>
  );
}

export function CoefficientInput({
  coefficientInput,
  editedValue,
  unit,
  nominalPowerKW,
  onCoefficientChange,
  align,
  supplyLabel,
}: {
  supplyLabel: string;
  coefficientInput: string;
  editedValue: number | undefined;
  unit: CoefficientInputUnit;
  nominalPowerKW: number | undefined;
  onCoefficientChange: (value: string) => void;
  align: "start" | "end";
}) {
  const isEmpty = coefficientInput.trim() === "";
  const isInvalid = !isEmpty && !isValidCoefficientValue(editedValue);
  return (
    <TextField
      size="small"
      aria-label={`Coeficiente de ${supplyLabel}`}
      value={coefficientInput}
      onChange={(event) => onCoefficientChange(event.target.value)}
      error={isInvalid || isEmpty}
      helperText={isInvalid ? getCoefficientInputErrorMessage(coefficientInput, unit, nominalPowerKW) : isEmpty ? "Obligatorio" : undefined}
      placeholder={unit === "percentage" ? "0,0000" : "0,00"}
      slotProps={{
        htmlInput: { inputMode: "decimal", style: { textAlign: align === "end" ? "right" : "left" } },
        input: {
          endAdornment: unit === "kw" ? <InputAdornment position="end">kW</InputAdornment> : undefined,
        },
      }}
      // 160px is a comfortable width for a table cell and a greedy one on a
      // 390px card, where it was taken out of the supply's name.
      sx={{ width: { xs: 108, sm: 160 } }}
    />
  );
}
