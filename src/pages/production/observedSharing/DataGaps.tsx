import type { FC } from "react";
import { Box, Typography } from "@mui/material";
import type { DataGapResponse, SharingObservationAnalysisResponse } from "../../../api/models";
import { sxStyles } from "../../../theme/sx";
import { colors } from "../../../theme/tokens";
import { supplyDisplayLabel, supplyLabelSource } from "../../../utils/supplyDisplayLabel";
import { formatDataRange } from "./observedSharingFormat";

/** The name the plant's own supply is listed under among the data gaps. */
const PLANT_SUPPLY_LABEL = "Planta (su propio punto de suministro)";

/** "N días incompletos · H h sin datos", in the singular for one day. */
const gapFigures = ({ incompleteDays, missingHours }: DataGapResponse) =>
  `${incompleteDays} ${incompleteDays === 1 ? "día incompleto" : "días incompletos"} · ${missingHours} h sin datos`;

interface Gap {
  key: string;
  name: string;
  /** The supply's CUPS, left out when it already is the name. */
  code?: string;
  gap: DataGapResponse;
}

interface DataGapsProps {
  analysis: Pick<SharingObservationAnalysisResponse, "dataGaps" | "plantDataGaps" | "analysedFrom" | "analysedTo">;
  /** Its heading level: "h3" under the unattributed production's section on an agreement's page, the only page that lists the gaps since #486. */
  heading: "h2" | "h3";
  headingId: string;
}

/**
 * Each supply's incomplete days and missing hours over the whole analysed
 * range, in the backend's order, then the plant's own supply's when it misses
 * any hour (UI-AGR-052). Reported as the backend counts them; they explain the
 * share without data, and say what data is missing.
 */
export const DataGaps: FC<DataGapsProps> = ({ analysis, heading, headingId }) => {
  const gaps: Gap[] = analysis.dataGaps.map(({ supply, ...gap }) => ({
    key: supply.id,
    name: supplyDisplayLabel(supply),
    code: supplyLabelSource(supply) === "code" ? undefined : supply.code,
    gap,
  }));
  if (analysis.plantDataGaps !== null && analysis.plantDataGaps.missingHours > 0) {
    gaps.push({ key: "plant", name: PLANT_SUPPLY_LABEL, gap: analysis.plantDataGaps });
  }
  const { analysedFrom: from, analysedTo: to } = analysis;

  return (
    <Box component="section" aria-labelledby={headingId} sx={{ mt: heading === "h3" ? 3 : 0 }}>
      <Typography
        id={headingId}
        variant={heading === "h2" ? "h6" : "subtitle1"}
        component={heading}
        sx={{ fontWeight: heading === "h2" ? 700 : 600, color: colors.text.primary }}
      >
        Días incompletos
      </Typography>
      {from !== null && to !== null && (
        <Typography variant="body2" sx={{ mt: 0.5, mb: 1.5, color: colors.text.subtle }}>
          {`${formatDataRange(from, to)} (todo el periodo analizado)`}
        </Typography>
      )}
      {gaps.length === 0 ? (
        <Typography variant="body2" sx={{ color: colors.text.body }}>
          Ningún punto tiene días incompletos en el periodo analizado.
        </Typography>
      ) : (
        <Box component="ul" sx={{ ...sxStyles.softPanel, listStyle: "none", m: 0, p: 0, overflow: "hidden" }}>
          {gaps.map(({ key, name, code, gap }) => (
            <Box
              component="li"
              key={key}
              sx={{ px: 2, py: 1.5, "&:not(:first-of-type)": { borderTop: `1px solid ${colors.divider}` } }}
            >
              <Typography sx={{ fontWeight: 600, color: colors.text.primary, overflowWrap: "anywhere" }}>{name}</Typography>
              {code && (
                <Typography variant="body2" sx={{ color: colors.text.subtle, overflowWrap: "anywhere" }}>
                  {code}
                </Typography>
              )}
              <Typography variant="body2" sx={{ color: colors.text.body, fontVariantNumeric: "tabular-nums" }}>
                {gapFigures(gap)}
              </Typography>
            </Box>
          ))}
        </Box>
      )}
    </Box>
  );
};
