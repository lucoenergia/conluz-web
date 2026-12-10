import {
  CoefficientObservationResponseStatus,
  SharingAgreementObservationSummaryResponseRecommendationsItem as Recommendation,
  SharingAnomalyResponseType,
  type LeavingObservationResponseStatus,
  type ObservationStatusCountsResponse,
  type SharingAnomalyCountsResponse,
} from "../../../api/models";
import { colors } from "../../../theme/tokens";

type ObservationStatus = CoefficientObservationResponseStatus;

/**
 * How a chip reads. None is the error hue: an observation that differs from
 * the registered agreement is something to look at, not a failure, and the
 * warning tone is the app's style for an anomaly.
 */
export type ObservationTone = "applied" | "dates" | "pending" | "neutral" | "warning" | "observed" | "proposed";

export const TONE_SX: Record<ObservationTone, { bgcolor: string; color: string; border?: string }> = {
  applied: { bgcolor: colors.success.surface, color: colors.success.main },
  dates: { bgcolor: colors.info.surface, color: colors.info.main },
  pending: { bgcolor: colors.brand.surface, color: colors.brand.main },
  neutral: { bgcolor: colors.background.surface, color: colors.secondary.main, border: `1px solid ${colors.border.light}` },
  warning: { bgcolor: colors.warning.surface, color: colors.warning.main },
  observed: { bgcolor: colors.brand.surface, color: colors.brand.main },
  // A proposed date is not evidence: outlined with a dashed line, never filled
  // like an observed one (UI-AGR-027).
  proposed: { bgcolor: colors.background.paper, color: colors.text.body, border: `1px dashed ${colors.text.subtle}` },
};

export const COEFFICIENT_STATUS_LABEL: Record<ObservationStatus, string> = {
  APPLIED_SAME_DATE: "Aplicado · misma fecha",
  APPLIED_DIFFERENT_DATE: "Aplicado · otra fecha",
  PENDING_APPLICATION: "Pendiente",
  NOT_DISTINGUISHABLE: "No distinguible",
  NOT_OBSERVED: "Sin observar",
  NO_DATA: "Sin datos de Datadis",
  NOT_OBSERVABLE: "No observable · punto de la planta",
};

/** A leaving row says "Salida" where it was applied; its other statuses read as a coefficient's. */
export const LEAVING_STATUS_LABEL: Record<LeavingObservationResponseStatus, string> = {
  ...COEFFICIENT_STATUS_LABEL,
  APPLIED_SAME_DATE: "Salida · misma fecha",
  APPLIED_DIFFERENT_DATE: "Salida · otra fecha",
};

export const STATUS_TONE: Record<ObservationStatus, ObservationTone> = {
  APPLIED_SAME_DATE: "applied",
  APPLIED_DIFFERENT_DATE: "dates",
  PENDING_APPLICATION: "pending",
  NOT_DISTINGUISHABLE: "neutral",
  NOT_OBSERVED: "warning",
  NO_DATA: "neutral",
  NOT_OBSERVABLE: "neutral",
};

/** The status counts in the order the card lists them, with the field each reads. */
export const STATUS_COUNT_ORDER: { status: ObservationStatus; count: keyof ObservationStatusCountsResponse }[] = [
  { status: CoefficientObservationResponseStatus.APPLIED_SAME_DATE, count: "appliedSameDate" },
  { status: CoefficientObservationResponseStatus.APPLIED_DIFFERENT_DATE, count: "appliedDifferentDate" },
  { status: CoefficientObservationResponseStatus.PENDING_APPLICATION, count: "pendingApplication" },
  { status: CoefficientObservationResponseStatus.NOT_DISTINGUISHABLE, count: "notDistinguishable" },
  { status: CoefficientObservationResponseStatus.NOT_OBSERVED, count: "notObserved" },
  { status: CoefficientObservationResponseStatus.NO_DATA, count: "noData" },
  { status: CoefficientObservationResponseStatus.NOT_OBSERVABLE, count: "notObservable" },
];

export const ANOMALY_TYPE_LABEL: Record<SharingAnomalyResponseType, string> = {
  UNKNOWN_COEFFICIENT: "Coeficiente no registrado",
  REVERTED: "Vuelve a un coeficiente anterior",
  ENERGY_OUTSIDE_AGREEMENT: "Recibe energía fuera del acuerdo",
  NO_ENERGY_IN_AGREEMENT: "No recibe energía en el acuerdo",
  APPLIED_EARLY: "Aplicado antes de plazo",
  APPLIED_LATE: "Aplicado tarde",
  NOT_APPLIED: "Coeficiente no aplicado",
};

/** The anomaly counts in the order the card lists them, with the field each reads. */
export const ANOMALY_COUNT_ORDER: { type: SharingAnomalyResponseType; count: keyof SharingAnomalyCountsResponse }[] = [
  { type: SharingAnomalyResponseType.UNKNOWN_COEFFICIENT, count: "unknownCoefficient" },
  { type: SharingAnomalyResponseType.NOT_APPLIED, count: "notApplied" },
  { type: SharingAnomalyResponseType.REVERTED, count: "reverted" },
  { type: SharingAnomalyResponseType.ENERGY_OUTSIDE_AGREEMENT, count: "energyOutsideAgreement" },
  { type: SharingAnomalyResponseType.NO_ENERGY_IN_AGREEMENT, count: "noEnergyInAgreement" },
  { type: SharingAnomalyResponseType.APPLIED_EARLY, count: "appliedEarly" },
  { type: SharingAnomalyResponseType.APPLIED_LATE, count: "appliedLate" },
];

/** A recommendation the analysis can make, other than "none". */
export type ActionableRecommendation = Exclude<Recommendation, "NONE">;

/** The recommendations that ask for something, in the order the analysis returned them. */
export const actionableRecommendations = (recommendations: Recommendation[]): ActionableRecommendation[] =>
  recommendations.filter((item): item is ActionableRecommendation => item !== Recommendation.NONE);

/** The name the unattributed production share is shown under; its formula is only in the help (UI-AGR-040). */
export const UNATTRIBUTED_PRODUCTION_LABEL = "Producción no atribuida";

/** The mark of a coefficient row whose supply leaves the distribution by dropping to 0 % (UI-AGR-030). */
export const LEAVES_DISTRIBUTION_LABEL = "Sale del reparto";

/** Why a row of "Salen del reparto" leaves (UI-AGR-030). */
export const LEAVING_REASON = { absent: "No está en este acuerdo", zero: "Pasa a 0 %" } as const;

/** The plant page's section, and header fact, for the anomalies attributed to no agreement (#486). */
export const UNATTRIBUTED_ANOMALIES_LABEL = "Anomalías sin acuerdo";

/**
 * How an anomaly comes to be attributed to no agreement (lucoenergia/conluz
 * OBS-004): next to the section's heading and in the help (UI-AGR-038).
 */
export const UNATTRIBUTED_ANOMALY_EXPLANATION =
  "Conluz asigna cada anomalía al acuerdo que Datadis muestra aplicado para ese punto cuando la anomalía empieza. Si empieza antes de que se observe ningún acuerdo aplicado para el punto (por ejemplo, con datos anteriores al primer acuerdo, o con datos erróneos), no hay acuerdo al que asignarla y no tiene β esperada.";
