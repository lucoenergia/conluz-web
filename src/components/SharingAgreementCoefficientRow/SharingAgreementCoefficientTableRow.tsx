import { Box, Checkbox, IconButton, TableCell, TableRow, Typography } from "@mui/material";
import type { FC } from "react";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import MoreVertIcon from "@mui/icons-material/MoreVert";
import { colors } from "../../theme/tokens";
import { formatCoefficientPercentage } from "../../pages/production/sharingAgreementCoefficientSums";
import {
  getApplicationStateDetail,
  getApplicationStateHeadline,
  getAvailableCoefficientActions,
  getEndStateLabel,
  isEndStateReadOnly,
} from "../../pages/production/sharingAgreementCoefficientState";
import { getRowIdentity } from "../../pages/production/sharingAgreementCoefficientIdentity";
import { supplyDisplayLabel } from "../../utils/supplyDisplayLabel";
import {
  CoefficientComparisonLine,
  CoefficientInput,
  NewSupplyBadge,
  PowerComparisonLine,
  RevertCoefficientSlot,
  type SharingAgreementCoefficientRowProps,
} from "./coefficientRowParts";
import { formatAssignedEnergy, formatOtherUnit } from "./coefficientRowFormat";

export const SharingAgreementCoefficientTableRow: FC<SharingAgreementCoefficientRowProps> = ({
  coefficient,
  nominalPowerKW,
  isEditing,
  inputUnit,
  coefficientInput,
  editedValue,
  onCoefficientChange,
  onRemove,
  onRevert,
  showStateColumns = true,
  comparison,
  isDraft = false,
  showSelectionColumn = false,
  selected,
  onToggleSelected,
  showActionsColumn = false,
  showHistoryAction = false,
  onOpenActionsMenu,
  actionsDisabled = false,
}) => {
  const endStateReadOnly = isEndStateReadOnly(coefficient.endState);
  const otherUnitValue = isEditing ? formatOtherUnit(editedValue, inputUnit ?? "percentage", nominalPowerKW) : undefined;
  const identity = getRowIdentity(coefficient.supply);
  const label = (coefficient.supply && supplyDisplayLabel(coefficient.supply)) || "suministro";
  const applicationStateDetail = getApplicationStateDetail(coefficient, isDraft);
  const availableActions = getAvailableCoefficientActions(coefficient.applicationState, coefficient.endState);
  // "Ver histórico" alone is reason enough to offer the menu — on a DRAFT the
  // lifecycle actions are withheld by the container, so without this the
  // button would never appear there.
  const hasMenu = showHistoryAction || availableActions.length > 0;
  // While editing, the draft side of the comparison is what's in the field,
  // so the difference retracks as the admin types.
  const draftValue = isEditing ? editedValue : coefficient.coefficient;
  // Each "Vigente" line follows the value in its own unit: the percentage line
  // sits under whichever column shows the percentage, the kW line under the kW.
  const isEditingInKw = isEditing && inputUnit === "kw";
  const coefficientLine = <CoefficientComparisonLine comparison={comparison} draftValue={draftValue} />;
  const powerLine = <PowerComparisonLine comparison={comparison} />;

  return (
    <TableRow>
      {showSelectionColumn && (
        <TableCell padding="checkbox">
          {onToggleSelected && availableActions.length > 0 && (
            <Checkbox
              checked={!!selected}
              onChange={onToggleSelected}
              inputProps={{ "aria-label": `Seleccionar ${label}` }}
            />
          )}
        </TableCell>
      )}
      <TableCell>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          <Typography variant="body2" fontWeight="600" sx={{ fontVariantNumeric: "tabular-nums" }}>
            {identity.primary}
          </Typography>
          {comparison?.kind === "new" && <NewSupplyBadge />}
        </Box>
      </TableCell>
      <TableCell>
        {identity.secondary !== null && (
          <Typography variant="body2" color="text.secondary" sx={{ fontVariantNumeric: "tabular-nums" }}>
            {identity.secondary}
          </Typography>
        )}
      </TableCell>
      <TableCell align="right">
        {isEditing && inputUnit && onCoefficientChange ? (
          <CoefficientInput
            coefficientInput={coefficientInput ?? ""}
            editedValue={editedValue}
            unit={inputUnit}
            nominalPowerKW={nominalPowerKW}
            onCoefficientChange={onCoefficientChange}
            align="end"
            supplyLabel={label}
          />
        ) : (
          <Typography variant="body2" fontWeight="600">
            {formatCoefficientPercentage(coefficient.coefficient ?? 0)}
          </Typography>
        )}
        {isEditingInKw ? powerLine : coefficientLine}
      </TableCell>
      <TableCell align="right">
        <Typography variant="body2" fontWeight="600">
          {isEditing ? otherUnitValue : formatAssignedEnergy(coefficient.coefficient, nominalPowerKW)}
        </Typography>
        {isEditingInKw ? coefficientLine : powerLine}
      </TableCell>
      {showStateColumns && (
        <TableCell>
          <Typography variant="body2">{getApplicationStateHeadline(coefficient)}</Typography>
          {applicationStateDetail && (
            <Typography variant="caption" color="text.secondary">
              {applicationStateDetail}
            </Typography>
          )}
        </TableCell>
      )}
      {showStateColumns && (
        <TableCell>
          <Typography variant="body2" sx={endStateReadOnly ? { color: colors.text.muted } : undefined}>
            {getEndStateLabel(coefficient)}
          </Typography>
        </TableCell>
      )}
      {isEditing && (
        <TableCell align="right">
          <Box sx={{ display: "inline-flex", alignItems: "center", gap: 0.25 }}>
            <RevertCoefficientSlot
              onRevert={onRevert}
              supplyLabel={label}
            />
            {onRemove && (
              <IconButton size="small" onClick={onRemove} aria-label={`Quitar ${label}`}>
                <DeleteOutlineIcon fontSize="small" />
              </IconButton>
            )}
          </Box>
        </TableCell>
      )}
      {showActionsColumn && (
        <TableCell padding="checkbox">
          {hasMenu && onOpenActionsMenu && (
            <IconButton
              size="small"
              disabled={actionsDisabled}
              onClick={(event) => onOpenActionsMenu(event, coefficient)}
              aria-label={`Más acciones para ${label}`}
            >
              <MoreVertIcon fontSize="small" />
            </IconButton>
          )}
        </TableCell>
      )}
    </TableRow>
  );
};
