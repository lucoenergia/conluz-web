import {
  SharingAnomalyResponseType,
  type ObservedDateResponse,
  type PlantResponse,
  type PlantSharingObservationResponse,
  type SharingAgreementObservationSummaryResponse,
  type SharingAgreementObservationResponse,
  type SharingAnomalyResponse,
} from "../../../api/models";
import { formatPercentage } from "../../../utils/formatPercentage";
import { groupAnomalies } from "./anomalyGroups";
import { formatDay } from "./observedSharingFormat";

/**
 * The anomalies the distributor answers for (UI-AGR-047). An early application
 * is claimed too: the help asks the admin to check the sent date first.
 */
const CLAIMABLE_TYPES: ReadonlySet<SharingAnomalyResponseType> = new Set([
  SharingAnomalyResponseType.NOT_APPLIED,
  SharingAnomalyResponseType.UNKNOWN_COEFFICIENT,
  SharingAnomalyResponseType.REVERTED,
  SharingAnomalyResponseType.ENERGY_OUTSIDE_AGREEMENT,
  SharingAnomalyResponseType.NO_ENERGY_IN_AGREEMENT,
  SharingAnomalyResponseType.APPLIED_EARLY,
  SharingAnomalyResponseType.APPLIED_LATE,
]);

/**
 * When an anomaly started, as far as the data tells: the latest day its start
 * may fall on, the end of a range, or the day the data starts on.
 */
const startDay = (anomaly: SharingAnomalyResponse) => anomaly.start.to;

/**
 * What a claim is built from: the analysis and its anomalies, one agreement's
 * or the plant's anomalies attributed to none.
 */
export type ClaimSource = Pick<PlantSharingObservationResponse, "analysis" | "sharingAgreements" | "unattributedAnomalies">;

/** One agreement's observation as a claim source: its own anomalies alone, none unattributed. */
export const agreementClaimSource = (observation: SharingAgreementObservationResponse): ClaimSource => ({
  analysis: observation.analysis,
  sharingAgreements: [observation.summary],
  unattributedAnomalies: [],
});

/**
 * The plant's anomalies attributed to no agreement as a claim source: those
 * alone, since each agreement's are claimed from its own page (#486).
 */
export const unattributedClaimSource = (observation: PlantSharingObservationResponse): ClaimSource => ({
  analysis: observation.analysis,
  sharingAgreements: [],
  unattributedAnomalies: observation.unattributedAnomalies,
});

/** A claimable anomaly with the summary of the agreement it is attributed to, if any. */
interface ClaimItem {
  anomaly: SharingAnomalyResponse;
  summary?: SharingAgreementObservationSummaryResponse;
}

/**
 * The source's claimable anomalies, attributed and not (UI-AGR-047): supplies in
 * the order the page lists them (UI-AGR-024), grouped as the page groups them
 * and then filtered, so a supply keeps its place even when its first anomaly
 * is not claimable; each supply's parts by start date, which the page does not
 * do. A stable sort keeps the analysis's order between parts starting the same day.
 * Each carries its agreement's summary, which the anomaly itself does not hold.
 */
function claimItems(source: ClaimSource): ClaimItem[] {
  const summaries = new Map(source.sharingAgreements.map((summary) => [summary.sharingAgreement.id, summary]));
  return groupAnomalies(source.sharingAgreements, source.unattributedAnomalies).flatMap((group) => {
    const summary = group.agreement && summaries.get(group.agreement.id);
    return group.supplies.flatMap(({ anomalies }) =>
      anomalies
        .filter((anomaly) => CLAIMABLE_TYPES.has(anomaly.type))
        .sort((a, b) => startDay(a).localeCompare(startDay(b)))
        .map((anomaly) => ({ anomaly, summary })),
    );
  });
}

/** The source's claimable anomalies, in the order the claim lists them (UI-AGR-047). */
export const claimableAnomalies = (source: ClaimSource): SharingAnomalyResponse[] =>
  claimItems(source).map(({ anomaly }) => anomaly);

/**
 * A share on the 0-1 scale as a Spanish percentage number with its decimals and
 * without its sign: the template writes " %" itself, with a plain space.
 */
const percentNumber = (value: number, decimals: number) =>
  formatPercentage(value, { minimumFractionDigits: decimals, maximumFractionDigits: decimals }).replace(/\s*%$/, "");

/** A registered coefficient is exact: 4 decimals (UI-AGR-048). */
const registered = (expectedBeta: number | null) =>
  expectedBeta === null ? "[COEFICIENTE COMUNICADO]" : percentNumber(expectedBeta, 4);

/** An observed β is approximate: 2 decimals, always after "aproximadamente" in the sentence (UI-AGR-048). */
const observed = (observedBeta: number) => percentNumber(observedBeta, 2);

/**
 * The day the agreement had to be applied from (Orden TED/1247/2021): its
 * legal activation date, never the anomaly's end, which may come before it.
 * The backend sends an early or late anomaly only for an agreement with one;
 * the placeholder keeps a contract break visible (UI-AGR-048).
 */
const legalDate = (summary: SharingAgreementObservationSummaryResponse | undefined) =>
  summary?.legalActivationDate ? formatDay(summary.legalActivationDate) : "[FECHA DE ACTIVACIÓN LEGAL]";

/**
 * What the distributor applied, by type, and, for a swap, the supply it is
 * swapped with by its CUPS. It follows the period, after a comma, so it starts
 * in lower case.
 */
function sentence({ anomaly, summary }: ClaimItem): string {
  const expected = registered(anomaly.expectedBeta);
  const beta = observed(anomaly.observedBeta);
  switch (anomaly.type) {
    case SharingAnomalyResponseType.NOT_APPLIED: {
      const text = `no se le ha aplicado el coeficiente comunicado de ${expected} %; recibe aproximadamente un ${beta} %.`;
      return anomaly.swappedWith
        ? `${text} Este porcentaje coincide con el coeficiente comunicado para el punto CUPS ${anomaly.swappedWith.code}, y a ese punto se le aplica el de este: los coeficientes de ambos puntos parecen intercambiados.`
        : text;
    }
    case SharingAnomalyResponseType.UNKNOWN_COEFFICIENT:
      return `se le ha aplicado aproximadamente un ${beta} %, cuando el coeficiente comunicado es ${expected} %.`;
    case SharingAnomalyResponseType.REVERTED:
      return `se le vuelve a aplicar aproximadamente un ${beta} %, que corresponde a un reparto anterior, en lugar del coeficiente comunicado de ${expected} %.`;
    case SharingAnomalyResponseType.ENERGY_OUTSIDE_AGREEMENT:
      return `recibe aproximadamente un ${beta} % de la energía de la instalación, aunque no figura en el reparto comunicado.`;
    case SharingAnomalyResponseType.NO_ENERGY_IN_AGREEMENT:
      return `no recibe energía de la instalación, aunque su coeficiente comunicado es ${expected} %.`;
    case SharingAnomalyResponseType.APPLIED_EARLY:
      return `se le aplicó el coeficiente comunicado de ${expected} % antes del ${legalDate(summary)}, fecha desde la que debía aplicarse según la Orden TED/1247/2021.`;
    case SharingAnomalyResponseType.APPLIED_LATE:
      return `se le aplicó aproximadamente un ${beta} % en lugar del coeficiente comunicado de ${expected} %, que según la Orden TED/1247/2021 debía aplicarse desde el ${legalDate(summary)}.`;
    default:
      throw new Error(`Not a claimable anomaly type: ${anomaly.type}`);
  }
}

/**
 * When the anomaly lasted, opening its item. A start the data pins to one day
 * reads "Del …"; one known only within a range, or one the data starts on,
 * reads "Desde …".
 */
function period(start: ObservedDateResponse, end: string | null, analysedTo: string): string {
  const until = end === null ? `la fecha de los últimos datos publicados (${formatDay(analysedTo)})` : `el ${formatDay(end)}`;
  if (start.from === start.to) {
    return end === null ? `Desde el ${formatDay(start.to)} hasta ${until}` : `Del ${formatDay(start.to)} al ${formatDay(end)}`;
  }
  const from =
    start.from === null
      ? `Desde el ${formatDay(start.to)} o antes`
      : `Desde una fecha entre el ${formatDay(start.from)} y el ${formatDay(start.to)}`;
  return `${from} hasta ${until}`;
}

/**
 * The claim to the distributor (UI-AGR-048): plain text from the fixed
 * template of #436, with what the observed sharing response says filled in and
 * the rest left as bracketed placeholders. Supplies are named by their CUPS
 * only; nothing internal to Conluz, such as a supply's or the plant's name,
 * appears, nor the agreement an anomaly is attributed to. One numbered item
 * per claimable anomaly part (UI-AGR-047), its period first.
 * Built from the response already on the page; nothing is requested.
 */
export function buildClaimText(source: ClaimSource, plant: Pick<PlantResponse, "regulatoryCode">): string {
  const cau = plant.regulatoryCode?.trim() || "[CAU]";
  const analysedTo = source.analysis.analysedTo ?? "";
  const items = claimItems(source).map(
    (item, index) =>
      `${index + 1}. CUPS ${item.anomaly.supply.code}.\n${period(item.anomaly.start, item.anomaly.end, analysedTo)}, ${sentence(item)}`,
  );

  return [
    `Asunto: Revisión del reparto de autoconsumo colectivo – CAU ${cau}`,
    "Estimados señores de [NOMBRE DE LA DISTRIBUIDORA]:",
    `Me dirijo a ustedes en nombre de [NOMBRE DE LA COMUNIDAD O DEL TITULAR], en relación con la instalación de autoconsumo colectivo con CAU ${cau}.`,
    "Según los datos de consumo y producción publicados en Datadis, en los siguientes puntos de suministro el reparto aplicado no coincide con los coeficientes comunicados:",
    ...items,
    "Les solicito que revisen la aplicación de los coeficientes en estos puntos de suministro, que corrijan el reparto conforme a los coeficientes comunicados y que, en su caso, regularicen la facturación del periodo afectado. [AÑADIR O QUITAR PETICIONES]",
    "Quedo a la espera de su respuesta. Pueden contactar conmigo en [TELÉFONO O CORREO ELECTRÓNICO].",
    "Atentamente,\n[NOMBRE Y APELLIDOS]\n[CARGO EN LA COMUNIDAD]",
    "Nota: los porcentajes observados son aproximados y se han calculado a partir de los datos diarios publicados en Datadis.",
  ].join("\n\n");
}
