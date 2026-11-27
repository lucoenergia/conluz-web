import { useRef, useState, type FC } from "react";
import { Alert, Button, CircularProgress, Typography } from "@mui/material";
import DownloadOutlinedIcon from "@mui/icons-material/DownloadOutlined";
import type { SupplyDatadisConsumptionMonthResponse, SupplyResponse } from "../../api/models";
import { LoadErrorAlert } from "../../components/LoadErrorAlert";
import { MonthField } from "../../components/MonthField";
import { ResponsiveOverlay } from "../../components/ResponsiveOverlay";
import { getFirstCataloguedErrorMessage } from "../../errors/apiErrorCatalogue";
import type { Action, SupplyHourlyCurveDownloadResult } from "../../hooks/actions";
import { colors } from "../../theme/tokens";
import { monthLabel, monthPhrase, toMonthParam } from "../../utils/calendarMonth";
import { useSupplyHourlyCurveMonths } from "./useSupplyHourlyCurveMonths";
import { useSupplyLatestMonth } from "./useSupplyLatestMonth";

const NO_DATA = "Todavía no hay datos de Datadis para este punto.";
const FILE_DESCRIPTION = "Un fichero CSV con los datos horarios de Datadis de este punto, listo para abrir en una hoja de cálculo.";
const MONTHS_LOAD_ERROR = "No se pudieron cargar los meses con datos de este punto.";

const failureMessage = (month: string) => `No se pudo descargar la curva horaria de ${monthPhrase(month)}. Inténtalo de nuevo.`;

/** How many months have data, and from which to which: `months` newest first. */
const rangeSentence = (months: readonly string[]): string =>
  months.length === 1
    ? `Hay datos de 1 mes: ${monthPhrase(months[0])}.`
    : `Hay datos de ${months.length} meses, de ${monthPhrase(months[months.length - 1])} a ${monthPhrase(months[0])}.`;

/** "Octubre de 2026 · completo", or "Noviembre de 2026 · 312 de 720 horas". */
const completenessLabel = ({ month, hoursWithData, expectedHours }: SupplyDatadisConsumptionMonthResponse): string =>
  `${monthLabel(month)} · ${hoursWithData === expectedHours ? "completo" : `${hoursWithData} de ${expectedHours} horas`}`;

export interface SupplyHourlyCurveDialogProps {
  supply: SupplyResponse;
  /** Required: the dialog is mounted only by a caller that was handed the action. */
  download: Action<[month: string], SupplyHourlyCurveDownloadResult>;
  onClose: () => void;
}

/**
 * Downloads one calendar month of the supply's hourly Datadis curve (#457).
 * It offers exactly the months the server lists as holding records, each with
 * how complete it is, and preselects the supply's latest published month when
 * it is one of them, otherwise the newest (UI-SUP-031). A failure stays in the
 * overlay, with the month still selected to retry (UI-SUP-032).
 */
export const SupplyHourlyCurveDialog: FC<SupplyHourlyCurveDialogProps> = ({ supply, download, onClose }) => {
  const [chosen, setChosen] = useState<string | null>(null);
  const [failure, setFailure] = useState<{ month: string; message: string } | null>(null);
  // A second press before the pending state has rendered must not send twice.
  const sending = useRef(false);

  const listing = useSupplyHourlyCurveMonths(supply);
  const latest = useSupplyLatestMonth(supply);

  const listed = listing.status === "ready" ? [...listing.months].sort((a, b) => b.month.localeCompare(a.month)) : [];
  const options = listed.map((entry) => entry.month);
  const labels = new Map(listed.map((entry) => [entry.month, completenessLabel(entry)]));

  const latestMonth = latest.status === "ready" ? toMonthParam(latest.anchor) : undefined;
  // Unknown until both the listing and the latest month have answered; the
  // latest published month when listed, otherwise the newest listed month.
  const preselected =
    options.length === 0 || latest.status === "loading"
      ? null
      : latestMonth && options.includes(latestMonth)
        ? latestMonth
        : options[0];
  const selected = chosen ?? preselected;
  const inFlight = download.isPending;
  const hasMonths = listing.status === "loading" || options.length > 0;

  const selectMonth = (month: string) => {
    setChosen(month);
    setFailure(null);
  };

  const submit = async () => {
    if (selected === null || sending.current) return;
    sending.current = true;
    setFailure(null);
    try {
      const result = await download.run(selected);
      if ("error" in result) setFailure({ month: selected, message: getFirstCataloguedErrorMessage(result.error, failureMessage(selected)) });
      else onClose();
    } finally {
      sending.current = false;
    }
  };

  return (
    <ResponsiveOverlay
      open
      title="Descargar curva horaria"
      size="compact"
      inFlight={inFlight}
      // With nothing to download, "Cerrar" is the overlay's only control (UI-OVL-010).
      hideCloseIcon={!hasMonths || listing.status === "error"}
      onClose={onClose}
      actions={({ requestClose }) => (
        <>
          <Button
            variant="outlined"
            size="large"
            disabled={inFlight}
            onClick={requestClose}
            sx={{ minHeight: 44, flex: { xs: 1, md: "none" } }}
          >
            {hasMonths && listing.status !== "error" ? "Cancelar" : "Cerrar"}
          </Button>
          {hasMonths && listing.status !== "error" && (
            <Button
              variant="contained"
              size="large"
              disabled={selected === null || inFlight}
              onClick={() => void submit()}
              startIcon={inFlight ? <CircularProgress size={18} color="inherit" /> : <DownloadOutlinedIcon />}
              sx={{ minHeight: 44, flex: { xs: 1, md: "none" } }}
            >
              {inFlight ? "Descargando…" : "Descargar"}
            </Button>
          )}
        </>
      )}
    >
      {listing.status === "error" ? (
        <LoadErrorAlert message={MONTHS_LOAD_ERROR} onRetry={listing.retry} />
      ) : !hasMonths ? (
        <Typography variant="body2" sx={{ color: colors.text.body }}>
          {NO_DATA}
        </Typography>
      ) : (
        <>
          {failure && (
            <Alert severity="error" role="alert">
              {failure.message}
            </Alert>
          )}
          {options.length > 0 && (
            <Typography variant="body2" sx={{ color: colors.text.body }}>
              {rangeSentence(options)}
            </Typography>
          )}
          <MonthField
            selectedMonth={selected ?? ""}
            monthOptions={options}
            onMonthChange={selectMonth}
            optionLabel={(month) => labels.get(month) ?? monthLabel(month)}
            loading={selected === null}
            disabled={inFlight}
          />
          <Typography variant="body2" sx={{ color: colors.text.body }}>
            {FILE_DESCRIPTION}
          </Typography>
        </>
      )}
    </ResponsiveOverlay>
  );
};
