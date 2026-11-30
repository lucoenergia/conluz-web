import { useRef, useState, type ChangeEvent, type FC } from "react";
import { Alert, Box, Button, Chip, CircularProgress, Typography } from "@mui/material";
import UploadFileOutlinedIcon from "@mui/icons-material/UploadFileOutlined";
import type { ImportSupplyHourlyCurveResponse } from "../../api/models";
import { ActionStatus } from "../../components/ActionStatus";
import { Notice } from "../../components/Notice";
import { OVERLAY_FOCUS_TARGET, ResponsiveOverlay } from "../../components/ResponsiveOverlay";
import type { Action, SupplyHourlyCurveImportResult } from "../../hooks/actions";
import { colors, radii } from "../../theme/tokens";
import { hourlyCurveUploadRefusal, importedSentence, type HourlyCurveUploadRefusal } from "./hourlyCurveUpload";

const ACCEPTED_FORMAT = "Por ahora solo se admiten ficheros descargados de e-distribución.";
const GUIDE_HEADING = "Cómo descargar el fichero";
const GUIDE_STEPS = [
  "Entra en el área privada de e-distribución.",
  "Abre la curva de consumo y elige «Datos horarios» con «Todas las magnitudes de energía».",
  "Descarga el fichero CSV y súbelo aquí.",
];
const DATADIS_NOTE =
  "Las horas de los últimos 24 meses se volverán a sustituir por los datos de Datadis en la próxima sincronización si Datadis los tiene.";
const ERRORS_LABEL = "Errores del fichero";

export interface SupplyHourlyCurveUploadDialogProps {
  /** Required: the dialog is mounted only by a caller that was handed the action. */
  upload: Action<[file: File], SupplyHourlyCurveImportResult>;
  onClose: () => void;
}

/**
 * Uploads an e-distribución hourly CSV into the supply's hourly consumption
 * (#463). It says, before the file picker, which files it takes, how to get
 * one and what Datadis does to recent hours (UI-SUP-033). A refused file stays
 * chosen, with the reason for each invalid row or day (UI-SUP-034). A stored
 * file shows what was stored, and "Cerrar" alone (UI-SUP-035).
 */
export const SupplyHourlyCurveUploadDialog: FC<SupplyHourlyCurveUploadDialogProps> = ({ upload, onClose }) => {
  const [file, setFile] = useState<File | null>(null);
  const [refusal, setRefusal] = useState<HourlyCurveUploadRefusal | null>(null);
  const [imported, setImported] = useState<ImportSupplyHourlyCurveResponse | null>(null);
  // A second press before the pending state has rendered must not send twice.
  const sending = useRef(false);
  const inFlight = upload.isPending;

  const chooseFile = (event: ChangeEvent<HTMLInputElement>) => {
    const chosen = event.target.files?.[0] ?? null;
    // Cleared so that choosing the same file again, once corrected, still counts.
    event.target.value = "";
    if (!chosen) return;
    setFile(chosen);
    setRefusal(null);
  };

  const submit = async () => {
    if (!file || sending.current) return;
    sending.current = true;
    setRefusal(null);
    try {
      const result = await upload.run(file);
      if ("error" in result) setRefusal(hourlyCurveUploadRefusal(result.error));
      else setImported(result.imported);
    } finally {
      sending.current = false;
    }
  };

  return (
    <ResponsiveOverlay
      open
      title="Subir curva horaria"
      size="form"
      inFlight={inFlight}
      // A file chosen and not stored yet; a result has nothing left to lose.
      dirty={!inFlight && !imported && file !== null}
      // The result's "Cerrar" is the overlay's only control (UI-OVL-010).
      hideCloseIcon={!!imported}
      // Each step replaces the last: focus moves to the new one (UI-OVL-009).
      contentKey={imported ? "result" : refusal ? "refused" : "guide"}
      onClose={onClose}
      actions={({ requestClose }) =>
        imported ? (
          <Button variant="contained" size="large" onClick={onClose} sx={{ minHeight: 44, flex: { xs: 1, md: "none" } }}>
            Cerrar
          </Button>
        ) : (
          <>
            <Button
              variant="outlined"
              size="large"
              disabled={inFlight}
              onClick={requestClose}
              sx={{ minHeight: 44, flex: { xs: 1, md: "none" } }}
            >
              Cancelar
            </Button>
            <Button
              variant="contained"
              size="large"
              disabled={file === null || inFlight}
              onClick={() => void submit()}
              startIcon={inFlight ? <CircularProgress size={18} color="inherit" /> : <UploadFileOutlinedIcon />}
              sx={{ minHeight: 44, flex: { xs: 1, md: "none" } }}
            >
              {inFlight ? "Subiendo…" : "Subir"}
            </Button>
          </>
        )
      }
    >
      {imported ? (
        <Notice severity="success" {...OVERLAY_FOCUS_TARGET} tabIndex={-1}>
          {importedSentence(imported)}
        </Notice>
      ) : (
        <>
          {refusal && (
            <Alert severity="error" {...OVERLAY_FOCUS_TARGET} tabIndex={-1}>
              {refusal.summary}
              {refusal.lines.length > 0 && (
                // No height of its own: the overlay's body scrolls (UI-OVL-007).
                <Box
                  component="ul"
                  aria-label={ERRORS_LABEL}
                  sx={{ m: 0, mt: 1, pl: 2.5, display: "flex", flexDirection: "column", gap: 0.5 }}
                >
                  {refusal.lines.map(({ line, message }, index) => (
                    <li key={index}>{line === undefined ? message : `Línea ${line}: ${message}`}</li>
                  ))}
                </Box>
              )}
            </Alert>
          )}
          <Notice severity="info">{ACCEPTED_FORMAT}</Notice>
          <Box>
            <Typography component="h3" variant="subtitle2" sx={{ mb: 1 }}>
              {GUIDE_HEADING}
            </Typography>
            <Box component="ol" sx={{ m: 0, pl: 2.5, display: "flex", flexDirection: "column", gap: 0.5 }}>
              {GUIDE_STEPS.map((step) => (
                <Typography component="li" variant="body2" key={step} sx={{ color: colors.text.body }}>
                  {step}
                </Typography>
              ))}
            </Box>
          </Box>
          <Typography variant="body2" sx={{ color: colors.text.body }}>
            {DATADIS_NOTE}
          </Typography>
          <Box sx={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 1.5 }}>
            <Button
              variant="outlined"
              component="label"
              disabled={inFlight}
              startIcon={<UploadFileOutlinedIcon />}
              // Where the overlay leaves focus on open; a refusal takes it instead.
              {...(refusal ? {} : OVERLAY_FOCUS_TARGET)}
            >
              Seleccionar fichero CSV
              <input type="file" accept=".csv,text/csv" hidden disabled={inFlight} onChange={chooseFile} />
            </Button>
            {file && <Chip label={file.name} sx={{ borderRadius: radii.small, maxWidth: "100%" }} />}
          </Box>
        </>
      )}
      {/* In place from the moment the dialog opens, so the result is announced. */}
      <ActionStatus message={imported ? importedSentence(imported) : ""} />
    </ResponsiveOverlay>
  );
};
