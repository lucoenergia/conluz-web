import { Box, Checkbox, IconButton, Typography } from "@mui/material";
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

/**
 * Footprint of a `size="small"` Checkbox (20px icon + 9px padding either side).
 * Held as a minimum rather than a fixed width so the empty slot tracks the real
 * control if MUI's metrics ever change.
 */
const SELECTION_SLOT_WIDTH = 38;

export const SharingAgreementCoefficientCard: FC<SharingAgreementCoefficientRowProps> = ({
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
  const showCheckbox = showSelectionColumn && !!onToggleSelected && availableActions.length > 0;
  const draftValue = isEditing ? editedValue : coefficient.coefficient;

  return (
    <Box
      sx={{
        display: "flex",
        flexDirection: "column",
        gap: 0.5,
        py: 1.5,
        borderBottom: `1px solid ${colors.divider}`,
      }}
    >
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          gap: { xs: 1, sm: 2 },
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center", gap: 0.5, flex: 1, minWidth: 0 }}>
          {showSelectionColumn && (
            <Box
              sx={{
                minWidth: SELECTION_SLOT_WIDTH,
                display: "flex",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              {showCheckbox && (
                <Checkbox
                  checked={!!selected}
                  onChange={onToggleSelected}
                  size="small"
                  inputProps={{ "aria-label": `Seleccionar ${label}` }}
                />
              )}
            </Box>
          )}
          {/* Wraps rather than truncates: a CUPS identifies the supply, and an
              elided one identifies nothing. */}
          <Typography
            variant="body2"
            fontWeight="600"
            sx={{ fontVariantNumeric: "tabular-nums", minWidth: 0, wordBreak: "break-word" }}
          >
            {identity.primary}
          </Typography>
          {comparison?.kind === "new" && <NewSupplyBadge />}
        </Box>
        <Box sx={{ display: "flex", alignItems: "center", gap: 0.5, flexShrink: 0 }}>
          {isEditing && inputUnit && onCoefficientChange ? (
            <CoefficientInput
              coefficientInput={coefficientInput ?? ""}
              editedValue={editedValue}
              unit={inputUnit}
              nominalPowerKW={nominalPowerKW}
              onCoefficientChange={onCoefficientChange}
              align="start"
              supplyLabel={label}
            />
          ) : (
            <Box sx={{ display: "flex", flexDirection: "column", alignItems: "flex-end" }}>
              <Typography variant="body2" fontWeight="600">
                {formatCoefficientPercentage(coefficient.coefficient ?? 0)}
              </Typography>
              <Typography variant="caption" sx={{ color: colors.text.secondary }}>
                {formatAssignedEnergy(coefficient.coefficient, nominalPowerKW)}
              </Typography>
            </Box>
          )}
          {isEditing && (
            <RevertCoefficientSlot
              onRevert={onRevert}
              supplyLabel={label}
            />
          )}
          {isEditing && onRemove && (
            <IconButton size="small" onClick={onRemove} aria-label={`Quitar ${label}`}>
              <DeleteOutlineIcon fontSize="small" />
            </IconButton>
          )}
          {!isEditing && showActionsColumn && hasMenu && onOpenActionsMenu && (
            <IconButton
              size="small"
              disabled={actionsDisabled}
              onClick={(event) => onOpenActionsMenu(event, coefficient)}
              aria-label={`Más acciones para ${label}`}
            >
              <MoreVertIcon fontSize="small" />
            </IconButton>
          )}
        </Box>
      </Box>

      {identity.secondary !== null && (
        <Typography variant="caption" sx={{ color: colors.text.secondary, fontVariantNumeric: "tabular-nums" }}>
          {identity.secondary}
        </Typography>
      )}

      {isEditing && (
        <Typography variant="caption" sx={{ color: colors.text.secondary }}>
          {otherUnitValue}
        </Typography>
      )}

      {/* The card has no columns, so both lines sit together under the values
          they describe, percentage first, as in the table's reading order. */}
      <CoefficientComparisonLine comparison={comparison} draftValue={draftValue} />
      <PowerComparisonLine comparison={comparison} />

      {!isEditing && showStateColumns && (
        <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 2, mt: 0.5 }}>
          <Box>
            <Typography variant="body2">{getApplicationStateHeadline(coefficient)}</Typography>
            {applicationStateDetail && (
              <Typography variant="caption" sx={{ color: colors.text.secondary, display: "block" }}>
                {applicationStateDetail}
              </Typography>
            )}
          </Box>
          <Typography variant="body2" sx={endStateReadOnly ? { color: colors.text.muted } : undefined}>
            {getEndStateLabel(coefficient)}
          </Typography>
        </Box>
      )}
    </Box>
  );
};
