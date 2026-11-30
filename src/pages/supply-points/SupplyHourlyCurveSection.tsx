import { useState, type FC } from "react";
import { Box, Button } from "@mui/material";
import DownloadOutlinedIcon from "@mui/icons-material/DownloadOutlined";
import UploadFileOutlinedIcon from "@mui/icons-material/UploadFileOutlined";
import type { SupplyResponse } from "../../api/models";
import { DetailSection } from "../../components/DetailSection";
import type { Action, SupplyHourlyCurveDownloadResult, SupplyHourlyCurveImportResult } from "../../hooks/actions";
import { useOverlayOpener } from "../../hooks/useOverlayOpener";
import { SupplyHourlyCurveDialog } from "./SupplyHourlyCurveDialog";
import { SupplyHourlyCurveUploadDialog } from "./SupplyHourlyCurveUploadDialog";
import { HOURLY_CURVE_ICON } from "./sectionIcons";
import { SUPPLY_SECTION_IDS } from "./supplySections";

export interface SupplyHourlyCurveSectionProps {
  supply: SupplyResponse;
  /** Required: the section is mounted only for a caller to whom the supply reports `canRead` (UI-SUP-030). */
  download: Action<[month: string], SupplyHourlyCurveDownloadResult>;
  /** Handed only to a caller to whom the supply reports `canImportHourlyCurve` (UI-SUP-030). */
  upload?: Action<[file: File], SupplyHourlyCurveImportResult>;
}

/**
 * "Curva horaria" (#457): the way to the supply's raw hourly Datadis curve,
 * one month at a time, for a spreadsheet, and for a community admin the
 * upload of a distributor's file (#463). Each button opens its overlay; focus
 * returns to it once the overlay closes.
 */
export const SupplyHourlyCurveSection: FC<SupplyHourlyCurveSectionProps> = ({ supply, download, upload }) => {
  const [isOpen, setIsOpen] = useState(false);
  const opener = useOverlayOpener(isOpen);
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const uploadOpener = useOverlayOpener(isUploadOpen);

  return (
    <DetailSection
      id={SUPPLY_SECTION_IDS.hourlyCurve}
      title="Curva horaria"
      description="Descarga los datos horarios de Datadis de este punto, mes a mes, para analizarlos en una hoja de cálculo."
      icon={HOURLY_CURVE_ICON}
    >
      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1.5 }}>
        <Button
          variant="contained"
          startIcon={<DownloadOutlinedIcon />}
          onClick={(event) => {
            opener.record(event.currentTarget);
            setIsOpen(true);
          }}
        >
          Descargar curva horaria
        </Button>
        {upload && (
          <Button
            variant="outlined"
            startIcon={<UploadFileOutlinedIcon />}
            onClick={(event) => {
              uploadOpener.record(event.currentTarget);
              setIsUploadOpen(true);
            }}
          >
            Subir curva horaria
          </Button>
        )}
      </Box>
      {isOpen && <SupplyHourlyCurveDialog supply={supply} download={download} onClose={() => setIsOpen(false)} />}
      {/* Mounted on open, with the gate of the button that opens it. */}
      {isUploadOpen && upload && <SupplyHourlyCurveUploadDialog upload={upload} onClose={() => setIsUploadOpen(false)} />}
    </DetailSection>
  );
};
