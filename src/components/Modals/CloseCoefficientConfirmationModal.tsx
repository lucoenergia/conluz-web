import { useEffect, useState, type FC, type SyntheticEvent } from "react";
import { Typography } from "@mui/material";
import { DesktopDatePicker } from "@mui/x-date-pickers/DesktopDatePicker";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import dayjs, { type Dayjs } from "dayjs";
import "dayjs/locale/es";
import EventBusyOutlinedIcon from "@mui/icons-material/EventBusyOutlined";
import { AppModal } from "./AppModal";
import { ConfirmationActions } from "./ConfirmationActions";
import { alphas, colors, fontSizes, radii } from "../../theme/tokens";
import type { SharingAgreementPartitionCoefficientResponse } from "../../api/models";
import { getCoefficientCupsLabel } from "../../pages/production/sharingAgreementCoefficientState";
import { dateChanged, getCoefficientDateDisabledReason } from "../../pages/production/coefficientDateValidation";
import { CoefficientDialogErrorPanel, CoefficientTargetSummary } from "./coefficientLifecycleDialogHelpers";
import { CommunityScopeHeader } from "../CommunityScopeHeader";
import { communityLabel, useActiveCommunityName } from "../../hooks/useActiveCommunityName";
import { todayInAppTimeZone } from "../../utils/zonedTime";

interface CloseCoefficientConfirmationModalProps {
  isOpen: boolean;
  coefficients: readonly [SharingAgreementPartitionCoefficientResponse, ...SharingAgreementPartitionCoefficientResponse[]] | undefined;
  /** How many of `coefficients` are currently hidden by the filter behind the modal — 0 for the row path. */
  hiddenCount?: number;
  isPending: boolean;
  errorMessages: string[] | null;
  onCancel: (event?: SyntheticEvent) => void;
  onConfirm: (date: Dayjs) => void;
}

export const CloseCoefficientConfirmationModal: FC<CloseCoefficientConfirmationModalProps> = ({
  isOpen,
  coefficients,
  hiddenCount = 0,
  isPending,
  errorMessages,
  onCancel,
  onConfirm,
}) => {
  const communityName = useActiveCommunityName();
  const isBatch = (coefficients?.length ?? 0) > 1;
  const [selectedDate, setSelectedDate] = useState<Dayjs | null>(null);
  const [dateValidationError, setDateValidationError] = useState<string | null>(null);
  // The field always opens empty.
  const initialDate = null;

  useEffect(() => {
    if (isOpen) {
      setSelectedDate(null);
      setDateValidationError(null);
    }
  }, [isOpen]);

  const confirmDisabledReason = getCoefficientDateDisabledReason(selectedDate, dateValidationError, isPending, "Guardando…");

  const handleConfirm = () => {
    if (!selectedDate || confirmDisabledReason) return;
    onConfirm(selectedDate);
  };

  return (
    <AppModal
      isOpen={isOpen}
      onClose={onCancel}
      size="compact"
      dirty={dateChanged(selectedDate, initialDate)}
      dismissible={!isPending}
      title={`Cerrar coeficiente en ${communityLabel(communityName)}`}
      scopeHeader={<CommunityScopeHeader name={communityName} />}
      icon={<EventBusyOutlinedIcon sx={{ fontSize: 28, color: "primary.main" }} />}
      iconBg={alphas.info.light}
      actions={
        <ConfirmationActions
          onConfirm={handleConfirm}
          confirmLabel="Cerrar (baja)"
          confirmColor="primary"
          confirmDisabled={confirmDisabledReason !== null}
          inFlight={isPending}
        />
      }
    >
      {isBatch ? (
        <CoefficientTargetSummary coefficients={coefficients!} hiddenCount={hiddenCount} />
      ) : (
        <Typography
          sx={{
            fontSize: fontSizes.md,
            fontWeight: 600,
            color: "secondary.main",
            mb: 2,
            backgroundColor: alphas.info.subtle,
            padding: "8px 12px",
            borderRadius: radii.default,
          }}
        >
          {getCoefficientCupsLabel(coefficients?.[0])}
        </Typography>
      )}
      <Typography sx={{ fontSize: fontSizes.lg, color: "text.secondary", lineHeight: 1.6, mb: 2 }}>
        {isBatch
          ? "A partir de la fecha indicada, estos suministros dejarán de recibir atribución de producción en este acuerdo. El último día en que reciben su coeficiente es el día anterior."
          : "A partir de la fecha indicada, este suministro dejará de recibir atribución de producción en este acuerdo. El último día en que recibe su coeficiente es el día anterior."}
      </Typography>
      <LocalizationProvider dateAdapter={AdapterDayjs} adapterLocale="es">
        <DesktopDatePicker
          label="Fecha de cierre"
          value={selectedDate}
          onChange={setSelectedDate}
          maxDate={dayjs(todayInAppTimeZone())}
          onError={(reason) => setDateValidationError(reason)}
          readOnly={isPending}
          slotProps={{
            textField: {
              size: "small",
              fullWidth: true,
              helperText: "No se permiten fechas futuras",
            },
          }}
        />
      </LocalizationProvider>
      <Typography variant="caption" sx={{ color: colors.text.subtle, display: "block", minHeight: "1.2em", mt: 0.5 }}>
        {confirmDisabledReason ?? ""}
      </Typography>
      <CoefficientDialogErrorPanel errorMessages={errorMessages} />
    </AppModal>
  );
};
