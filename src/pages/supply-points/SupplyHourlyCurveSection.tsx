import { useState, type FC } from "react";
import { Box, Button } from "@mui/material";
import DownloadOutlinedIcon from "@mui/icons-material/DownloadOutlined";
import type { SupplyResponse } from "../../api/models";
import { DetailSection } from "../../components/DetailSection";
import type { Action, SupplyHourlyCurveDownloadResult } from "../../hooks/actions";
import { useOverlayOpener } from "../../hooks/useOverlayOpener";
import { SupplyHourlyCurveDialog } from "./SupplyHourlyCurveDialog";
import { HOURLY_CURVE_ICON } from "./sectionIcons";
import { SUPPLY_SECTION_IDS } from "./supplySections";

export interface SupplyHourlyCurveSectionProps {
  supply: SupplyResponse;
  /** Required: the section is mounted only for a caller to whom the supply reports `canRead` (UI-SUP-030). */
  download: Action<[month: string], SupplyHourlyCurveDownloadResult>;
}

/**
 * "Curva horaria" (#457): the way to the supply's raw hourly Datadis curve,
 * one month at a time, for a spreadsheet. The button opens the download
 * overlay; focus returns to it once the overlay closes.
 */
export const SupplyHourlyCurveSection: FC<SupplyHourlyCurveSectionProps> = ({ supply, download }) => {
  const [isOpen, setIsOpen] = useState(false);
  const opener = useOverlayOpener(isOpen);

  return (
    <DetailSection
      id={SUPPLY_SECTION_IDS.hourlyCurve}
      title="Curva horaria"
      description="Descarga los datos horarios de Datadis de este punto, mes a mes, para analizarlos en una hoja de cálculo."
      icon={HOURLY_CURVE_ICON}
    >
      <Box>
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
      </Box>
      {isOpen && <SupplyHourlyCurveDialog supply={supply} download={download} onClose={() => setIsOpen(false)} />}
    </DetailSection>
  );
};
