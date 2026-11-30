import type { FC } from "react";
import { Box } from "@mui/material";
import { sxStyles } from "../../theme/sx";
import { DetailSection } from "../DetailSection";
import { COEFFICIENT_HISTORY_ICON } from "./sectionIcon";
import { CoefficientHistory } from "../CoefficientHistory";
import { useActiveCommunity } from "../../context/community.context";
// eslint no-restricted-imports allowlist (see eslint.config.js): the response is
// scoped in this component by selectPeriodsInCommunity.
import { useGetPartitionCoefficientHistory } from "../../api/supplies/supplies";
import { selectPeriodsInCommunity } from "../../pages/production/coefficientHistory";

export interface SupplyCoefficientHistorySectionProps {
  supplyId: string;
  /** Set when something on the screen jumps to this section. */
  id?: string;
}

/**
 * The supply's coefficient timeline across every plant it takes part in.
 *
 * Unlike the drawer this asks for no plantId, so a supply participating in
 * several plants renders one group per plant.
 *
 * Reachable by the supply owner, not only by an admin: the route carries no
 * community guard and the endpoint authorises the owner, withholding pending
 * periods from anyone who is not an admin of the supply's community.
 */
export const SupplyCoefficientHistorySection: FC<SupplyCoefficientHistorySectionProps> = ({ supplyId, id }) => {
  const activeCommunityId = useActiveCommunity();

  const { data, isLoading, error } = useGetPartitionCoefficientHistory(
    supplyId,
    undefined,
    { query: { enabled: !!supplyId } },
  );

  // Scoped to the selected community, not merely gated. GET /supplies/{id}
  // authorises the supply's own community admin OR its owner, independent of
  // which community is active here, and this route has no community guard --
  // so a supply from another community opens fine from a bookmark or a reload
  // after switching. Its agreements and coefficients must not be displayed.
  const periods = selectPeriodsInCommunity(data, activeCommunityId);

  return (
    <Box sx={sxStyles.pageContainer}>
      <Box data-testid="supply-coefficient-history">
        <DetailSection
          id={id}
          title="Histórico de coeficientes"
          description="Qué parte de la producción se ha asignado a este punto de suministro y desde cuándo, en cada planta en la que participa."
          icon={COEFFICIENT_HISTORY_ICON}
        >
          <CoefficientHistory
            periods={periods}
            // No community selected yet is still loading, not empty: the filter
            // returns undefined there, and rendering "sin periodos" would state
            // an absence that has not been established.
            isLoading={isLoading || (!!supplyId && periods === undefined && !error)}
            error={error}
            emptySubtitle="Este punto de suministro todavía no tiene ningún coeficiente aplicado."
          />
        </DetailSection>
      </Box>
    </Box>
  );
};
