import { useMemo, type FC } from "react";
import type { PlantResponse } from "../../../api/models";
import { DetailSummary, SummaryRow, type SummaryRowProps } from "../../../components/DetailSummary";
import { usePlantSharingAgreements } from "../../home/management/usePlantSharingAgreements";
import { computeSharingAgreementCounts } from "../useSharingAgreementsData";
import { agreementsSummaryText } from "./agreementsSummary";
import { AGREEMENTS_ICON, INTEGRATIONS_ICON, OBSERVED_SHARING_ICON, SURPLUS_CLAIM_ICON } from "./sectionIcons";
import { PLANT_SECTION_IDS } from "./plantSections";
import type { PlantIntegrationStatus } from "./usePlantIntegrationStatus";

/** Mounted only for a caller who may list the plant's agreements: it is what issues the read. */
const AgreementsRow: FC<{ plant: PlantResponse }> = ({ plant }) => {
  const { agreements } = usePlantSharingAgreements(plant);
  const status = useMemo(() => {
    if (!agreements) return undefined;
    const counts = computeSharingAgreementCounts(agreements);
    return { text: agreementsSummaryText(counts), tone: counts.vigentes > 0 ? "positive" : "neutral" } as const;
  }, [agreements]);
  return (
    <SummaryRow label="Acuerdos de reparto" icon={AGREEMENTS_ICON} status={status} target={PLANT_SECTION_IDS.agreements} />
  );
};

const INTEGRATION_STATUS: Partial<Record<PlantIntegrationStatus, SummaryRowProps["status"]>> = {
  active: { text: "Activa", tone: "positive" },
  disabled: { text: "Desactivada", tone: "neutral" },
  "not-configured": { text: "Sin configurar", tone: "neutral" },
};

export interface PlantSummaryProps {
  plant: PlantResponse | undefined;
  integrationStatus: PlantIntegrationStatus;
}

/**
 * "En esta planta": one row per section of the plant the caller may see, each
 * with that section's status and a jump to it, so a phone shows what needs
 * attention without scrolling past production (UI-PLT-002, UI-PLT-003).
 * With no row to show, the block is not rendered at all.
 *
 * It shows no title: under the plant's own header, its rows say what they are.
 * The name stays for assistive technology, which announces the region.
 */
export const PlantSummary: FC<PlantSummaryProps> = ({ plant, integrationStatus }) => {
  const showAgreements = plant?.capabilities.canListSharingAgreements === true;
  const showIntegration = plant?.capabilities.canManage === true;
  if (!plant || (!showAgreements && !showIntegration)) return null;

  return (
    <DetailSummary label="En esta planta">
      {showAgreements && <AgreementsRow plant={plant} />}
      {/* No status: the analysis is asked only from its own pages (#418). */}
      {showAgreements && (
        <SummaryRow
          label="Reparto observado"
          description="Comparación con Datadis"
          icon={OBSERVED_SHARING_ICON}
          target={PLANT_SECTION_IDS.observedSharing}
        />
      )}
      {showIntegration && (
        <SummaryRow
          label="Integración Huawei"
          icon={INTEGRATIONS_ICON}
          status={INTEGRATION_STATUS[integrationStatus]}
          target={PLANT_SECTION_IDS.integrations}
        />
      )}
      {/* No status: the claim is asked only from its own page (#455). */}
      {showIntegration && (
        <SummaryRow
          label="Reclamación de excedentes"
          description="Revisa el mes y descarga el fichero para la comercializadora"
          icon={SURPLUS_CLAIM_ICON}
          target={PLANT_SECTION_IDS.surplusClaim}
        />
      )}
    </DetailSummary>
  );
};
