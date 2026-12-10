import { useMemo, type FC } from "react";
import { Box, Typography } from "@mui/material";
import { InfoHint } from "../../../components/InfoHint";
import { sxStyles } from "../../../theme/sx";
import { colors, fontSizes } from "../../../theme/tokens";
import type { PlantResponse, PlantSharingObservationResponse } from "../../../api/models";
import { groupBySupply, type AgreementAnomalies } from "./anomalyGroups";
import { ClaimTextDialog } from "./ClaimTextDialog";
import { claimableAnomalies, unattributedClaimSource } from "./claimText";
import { ObservedAnomalies } from "./ObservedAnomalies";
import { UNATTRIBUTED_ANOMALY_EXPLANATION, UNATTRIBUTED_ANOMALIES_LABEL } from "./observedSharingLabels";

const HEADING_ID = "observed-unattributed-anomalies";

/** Why these anomalies are here and not on an agreement's page (UI-AGR-023). */
const LEAD =
  "Estas anomalías empiezan antes de que Datadis muestre aplicado ningún acuerdo de reparto para su punto de suministro, así que no se pueden asignar a ninguno. Por eso aparecen aquí y no en la página de un acuerdo. Las anomalías de cada acuerdo están en la página de ese acuerdo.";

/**
 * "Anomalías sin acuerdo" (#486): the plant's anomalies attributed to no
 * agreement, the only ones its page lists, since each agreement's are on that
 * agreement's page (UI-AGR-023). Grouped by supply as any others (UI-AGR-024),
 * with their own claim: those anomalies alone, offered when one is claimable
 * (UI-AGR-046, UI-AGR-047). Rendered by the page only when there is one.
 */
export const UnattributedAnomaliesSection: FC<{ plant: PlantResponse; observation: PlantSharingObservationResponse }> = ({
  plant,
  observation,
}) => {
  const anomalies = observation.unattributedAnomalies;
  const groups = useMemo<AgreementAnomalies[]>(
    () => [{ legalActivationDate: null, supplies: groupBySupply(anomalies), count: anomalies.length }],
    [anomalies],
  );
  const claimSource = useMemo(() => unattributedClaimSource(observation), [observation]);
  // This state is a computable analysis (UI-AGR-046).
  const hasClaim = useMemo(() => claimableAnomalies(claimSource).length > 0, [claimSource]);

  return (
    <Box component="section" aria-labelledby={HEADING_ID} sx={sxStyles.pageContainer}>
      <Box sx={sxStyles.softPanel}>
        <Box sx={{ mb: 2.5 }}>
          <Box sx={{ display: "flex", alignItems: "center" }}>
            <Typography id={HEADING_ID} variant="h6" component="h2" sx={{ fontWeight: 700, color: colors.text.primary }}>
              {UNATTRIBUTED_ANOMALIES_LABEL}
            </Typography>
            <InfoHint field={UNATTRIBUTED_ANOMALIES_LABEL} text={UNATTRIBUTED_ANOMALY_EXPLANATION} />
          </Box>
          <Typography
            sx={{ mt: 0.75, fontSize: fontSizes.xl, lineHeight: 1.5, color: colors.text.secondary, textWrap: "pretty" }}
          >
            {LEAD}
          </Typography>
        </Box>
        {hasClaim && (
          <Box sx={{ mb: 2 }}>
            <ClaimTextDialog source={claimSource} plant={plant} />
          </Box>
        )}
        <ObservedAnomalies groups={groups} showAgreements={false} defaultExpanded={false} />
      </Box>
    </Box>
  );
};
