import {
  SharingAgreementObservationSummaryResponseRecommendationsItem as Recommendation,
  SharingAnomalyResponseType,
  type SharingAgreementObservationSummaryResponse,
} from "../../../api/models";
import { ANOMALY_COUNT_ORDER, UNATTRIBUTED_PRODUCTION_LABEL } from "./observedSharingLabels";
import {
  formatPercentageOrNone,
  formatPoints,
  formatProductionShare,
  formatSignedPoints,
  isImpossibleUnattributedShare,
  toMillionths,
} from "./observedSharingFormat";
import {
  agreementObservationPath,
  OBSERVED_ANOMALIES_ANCHOR,
  UNATTRIBUTED_PRODUCTION_ANCHOR,
} from "./observedSharingRoutes";
import { applicationDatesPath } from "../applicationDates/applicationDatesRoutes";
import { breakdownTotals } from "./unattributedBreakdown";

/** How a finding's icon reads: the dates in the accent, anomalies as a warning, the rest neutral. */
export type FindingTone = "accent" | "neutral" | "warning";

/**
 * What the analysis found (#418): a recommendation, or the unattributed
 * production, which is a value the analysis returned and not one of its
 * recommendations (UI-AGR-039).
 */
export interface RecommendationFinding {
  kind: Exclude<Recommendation, "NONE"> | "UNATTRIBUTED_PRODUCTION";
  tone: FindingTone;
  title: string;
  /** Empty when there is nothing to detail. */
  detail: string;
  /** Where to act on it, worded apart from the title. */
  link?: { label: string; to: string };
}

const counted = (count: number, singular: string, plural: string) => `${count} ${count === 1 ? singular : plural}`;

/** An anomaly type in a count: lowercase, agreeing with the number. */
const ANOMALY_TYPE_COUNTED: Record<SharingAnomalyResponseType, [singular: string, plural: string]> = {
  UNKNOWN_COEFFICIENT: ["coeficiente no registrado", "coeficientes no registrados"],
  REVERTED: ["vuelve a un coeficiente anterior", "vuelven a un coeficiente anterior"],
  ENERGY_OUTSIDE_AGREEMENT: ["recibe energía fuera del acuerdo", "reciben energía fuera del acuerdo"],
  NO_ENERGY_IN_AGREEMENT: ["no recibe energía en el acuerdo", "no reciben energía en el acuerdo"],
  APPLIED_EARLY: ["aplicado antes de plazo", "aplicados antes de plazo"],
  APPLIED_LATE: ["aplicado tarde", "aplicados tarde"],
  NOT_APPLIED: ["coeficiente no aplicado", "coeficientes no aplicados"],
};

const joinNonEmpty = (parts: (string | false)[]) => parts.filter(Boolean).join(" · ");

/** Where an agreement's anomalies are listed. */
const anomaliesLink = (plantId: string, agreementId: string) => ({
  label: "Ver anomalías",
  to: `${agreementObservationPath(plantId, agreementId)}#${OBSERVED_ANOMALIES_ANCHOR}`,
});

/**
 * From 1 percentage point, the unattributed production or the registered share
 * of the supplies without data is worth a look (UI-AGR-039).
 */
export const UNATTRIBUTED_FINDING_THRESHOLD = 0.01;

/**
 * The unattributed production as a finding (UI-AGR-039), when it or the
 * registered share of the supplies without data reach the threshold, and
 * always when it is impossible. Its sentence states the unattributed
 * production as a share, then the breakdown's totals in points, so it adds up
 * to the section it links to (#486): the supplies' share without data, what
 * they lacked or had in excess (their deviations with the sign reversed), and
 * the share not registered or not observable.
 * An impossible share says instead by how much the supplies received more than
 * the plant produced; it stays a single finding.
 */
function unattributedProductionFinding(
  plantId: string,
  summary: SharingAgreementObservationSummaryResponse,
): RecommendationFinding[] {
  const share = summary.unallocatedShare;
  if (share === null) return [];
  const link = {
    label: "Ver desglose",
    to: `${agreementObservationPath(plantId, summary.sharingAgreement.id)}#${UNATTRIBUTED_PRODUCTION_ANCHOR}`,
  };
  if (isImpossibleUnattributedShare(share.unallocated)) {
    return [
      {
        kind: "UNATTRIBUTED_PRODUCTION",
        tone: "warning",
        title: "Reparto mayor que la producción",
        detail: `Los puntos reciben un ${formatPercentageOrNone(-share.unallocated, 1)} más de lo que produce la planta.`,
        link,
      },
    ];
  }
  const threshold = toMillionths(UNATTRIBUTED_FINDING_THRESHOLD);
  if (Math.abs(toMillionths(share.unallocated)) < threshold && toMillionths(share.registeredShareWithoutData) < threshold) {
    return [];
  }
  const totals = breakdownTotals(share);
  return [
    {
      kind: "UNATTRIBUTED_PRODUCTION",
      tone: "neutral",
      title: UNATTRIBUTED_PRODUCTION_LABEL,
      detail:
        `${formatProductionShare(share.unallocated)} de la producción no llegó a ningún punto con datos: ` +
        `${formatPoints(totals.withoutData)} por puntos sin datos y ` +
        `${formatSignedPoints(totals.lacked)} de lo que faltó o sobró a los puntos con datos` +
        (totals.unregistered !== 0 ? ` y ${formatSignedPoints(totals.unregistered)} sin registrar o no observable` : "") +
        ".",
      link,
    },
  ];
}

/**
 * Where each finding leads, as the agreement's page orders its sections
 * (#486): the supply rows, whose dates "Fijar fechas" sets and whose missing
 * application "Ir a desactivar" acts on, then the anomalies, then the
 * unattributed production's breakdown.
 */
const SECTION_ORDER: Record<RecommendationFinding["kind"], number> = {
  SET_DATES: 0,
  DEACTIVATE: 0,
  REVIEW_ANOMALIES: 1,
  UNATTRIBUTED_PRODUCTION: 2,
};

/**
 * An agreement's findings, in the order their sections appear on the
 * agreement's page, so "Qué revisar" reads as the page does (UI-AGR-039); the
 * analysis's order holds between findings of the same section. An impossible
 * unattributed production keeps its place and its warning tone. "None" is no
 * finding, so an agreement with nothing to review has none. Figures come from
 * the backend; nothing proposes a value.
 */
export function recommendationFindings(
  plantId: string,
  summary: SharingAgreementObservationSummaryResponse,
): RecommendationFinding[] {
  const agreementId = summary.sharingAgreement.id;
  const recommended = summary.recommendations.flatMap((recommendation): RecommendationFinding[] => {
    switch (recommendation) {
      case Recommendation.SET_DATES: {
        const coefficients = summary.coefficientStatusCounts;
        const leaving = summary.leavingStatusCounts.appliedDifferentDate;
        return [
          {
            kind: recommendation,
            tone: "accent",
            title: "Fechas distintas de las registradas",
            detail: joinNonEmpty([
              coefficients.appliedDifferentDate > 0 &&
                counted(coefficients.appliedDifferentDate, "aplicado en otra fecha", "aplicados en otra fecha"),
              coefficients.notDistinguishable > 0 &&
                counted(coefficients.notDistinguishable, "no distinguible", "no distinguibles"),
              leaving > 0 && counted(leaving, "salida en otra fecha", "salidas en otra fecha"),
            ]),
            // Opens the flow with the observed and proposed dates prefilled
            // (#419, UI-AGR-032). Like "Ir a desactivar", the link is not
            // gated here: these pages already require the plant's
            // canListSharingAgreements, and the flow itself sends home a
            // caller the agreement does not let manage it.
            link: { label: "Fijar fechas", to: applicationDatesPath(plantId, agreementId, { fromObserved: true }) },
          },
        ];
      }
      case Recommendation.DEACTIVATE:
        return [
          {
            kind: recommendation,
            tone: "neutral",
            title: "Sin aplicación observada",
            detail: "No se observa ningún coeficiente y no consta fecha de envío.",
            link: { label: "Ir a desactivar", to: `/plants/${plantId}/sharing-agreements/${agreementId}` },
          },
        ];
      case Recommendation.REVIEW_ANOMALIES: {
        const byType = ANOMALY_COUNT_ORDER.filter(({ count }) => summary.anomalyCounts[count] > 0);
        const total = byType.reduce((sum, { count }) => sum + summary.anomalyCounts[count], 0);
        return [
          {
            kind: recommendation,
            tone: "warning",
            title: counted(total, "anomalía", "anomalías"),
            detail: joinNonEmpty(
              byType.map(({ type, count }) => counted(summary.anomalyCounts[count], ...ANOMALY_TYPE_COUNTED[type])),
            ),
            link: anomaliesLink(plantId, agreementId),
          },
        ];
      }
      case Recommendation.NONE:
        return [];
    }
  });
  // A stable sort: the analysis's order holds within a section.
  return [...recommended, ...unattributedProductionFinding(plantId, summary)].sort(
    (a, b) => SECTION_ORDER[a.kind] - SECTION_ORDER[b.kind],
  );
}
