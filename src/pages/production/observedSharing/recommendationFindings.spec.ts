import { describe, expect, test } from "vitest";
import {
  SharingAgreementObservationSummaryResponseRecommendationsItem as Recommendation,
  SharingAnomalyResponseType,
} from "../../../api/models";
import {
  buildObservationStatusCounts,
  buildObservationSummary,
  buildSharingAgreementReference,
  buildSharingAnomaly,
  buildSharingAnomalyCounts,
  buildSupplyReference,
  buildUnallocatedShare,
  buildUnallocatedSupply,
} from "../../../test/fixtures";
import { ANOMALY_COUNT_ORDER, ANOMALY_TYPE_LABEL } from "./observedSharingLabels";
import { recommendationFindings } from "./recommendationFindings";

/** The agreement's applied window, which a share's figures are computed over. */
const APPLIED_WINDOW = { from: "2025-03-01", to: "2026-04-26" };

const summary = (overrides: Parameters<typeof buildObservationSummary>[0]) =>
  buildObservationSummary({ sharingAgreement: buildSharingAgreementReference({ id: "agreement-a" }), ...overrides });

describe("recommendationFindings", () => {
  test("UI-AGR-023: states the different dates in the singular, leaving out the counts that are zero", () => {
    const [finding] = recommendationFindings(
      "plant-a",
      summary({
        recommendations: [Recommendation.SET_DATES],
        coefficientStatusCounts: buildObservationStatusCounts({ appliedDifferentDate: 1 }),
        leavingStatusCounts: buildObservationStatusCounts({ appliedDifferentDate: 1 }),
      }),
    );

    expect(finding).toEqual({
      kind: Recommendation.SET_DATES,
      tone: "accent",
      title: "Fechas distintas de las registradas",
      detail: "1 aplicado en otra fecha · 1 salida en otra fecha",
      link: {
        label: "Fijar fechas",
        to: "/plants/plant-a/sharing-agreements/agreement-a/application-dates?desde=reparto-observado",
      },
    });
  });

  test("UI-AGR-023: states the different dates in the plural", () => {
    const [finding] = recommendationFindings(
      "plant-a",
      summary({
        recommendations: [Recommendation.SET_DATES],
        coefficientStatusCounts: buildObservationStatusCounts({ appliedDifferentDate: 2, notDistinguishable: 3 }),
        leavingStatusCounts: buildObservationStatusCounts({ appliedDifferentDate: 4 }),
      }),
    );

    expect(finding.detail).toBe("2 aplicados en otra fecha · 3 no distinguibles · 4 salidas en otra fecha");
  });

  test("UI-AGR-023: counts the anomalies by type, singular and plural, in the card's order", () => {
    const [one] = recommendationFindings(
      "plant-a",
      summary({ recommendations: [Recommendation.REVIEW_ANOMALIES], anomalyCounts: buildSharingAnomalyCounts({ reverted: 1 }) }),
    );
    const [many] = recommendationFindings(
      "plant-a",
      summary({
        recommendations: [Recommendation.REVIEW_ANOMALIES],
        anomalyCounts: buildSharingAnomalyCounts({
          unknownCoefficient: 2,
          reverted: 2,
          energyOutsideAgreement: 2,
          noEnergyInAgreement: 2,
          appliedEarly: 2,
        }),
      }),
    );

    expect([one.title, one.detail]).toEqual(["1 anomalía", "1 vuelve a un coeficiente anterior"]);
    expect([many.title, many.detail]).toEqual([
      "10 anomalías",
      "2 coeficientes no registrados · 2 vuelven a un coeficiente anterior · 2 reciben energía fuera del acuerdo · " +
        "2 no reciben energía en el acuerdo · 2 aplicados antes de plazo",
    ]);
    expect(many.link).toEqual({ label: "Ver anomalías", to: "/plants/plant-a/sharing-agreements/observed/agreement-a#anomalias" });
  });

  test("UI-AGR-023: counts early and late applications, singular and plural, early first", () => {
    const finding = (counts: Parameters<typeof buildSharingAnomalyCounts>[0]) =>
      recommendationFindings(
        "plant-a",
        summary({ recommendations: [Recommendation.REVIEW_ANOMALIES], anomalyCounts: buildSharingAnomalyCounts(counts) }),
      )[0];

    const one = finding({ appliedLate: 1, appliedEarly: 1 });
    const many = finding({ appliedLate: 3, appliedEarly: 2 });

    expect([one.title, one.detail]).toEqual(["2 anomalías", "1 aplicado antes de plazo · 1 aplicado tarde"]);
    expect([many.title, many.detail]).toEqual(["5 anomalías", "2 aplicados antes de plazo · 3 aplicados tarde"]);
  });

  test("UI-AGR-039: orders the findings by the section they lead to, the backend's order kept within one, and turns 'none' into no finding", () => {
    const findings = recommendationFindings(
      "plant-a",
      summary({
        recommendations: [Recommendation.REVIEW_ANOMALIES, Recommendation.DEACTIVATE, Recommendation.SET_DATES],
        anomalyCounts: buildSharingAnomalyCounts({ unknownCoefficient: 1 }),
      }),
    );

    expect(findings.map((finding) => finding.title)).toEqual([
      "Sin aplicación observada",
      "Fechas distintas de las registradas",
      "1 anomalía",
    ]);
    expect(findings[0].link).toEqual({ label: "Ir a desactivar", to: "/plants/plant-a/sharing-agreements/agreement-a" });
    expect(recommendationFindings("plant-a", summary({ recommendations: [Recommendation.NONE] }))).toEqual([]);
  });

  describe("UI-AGR-039: an impossible unattributed production share", () => {
    const withUnattributed = (unallocated: number, overrides: Parameters<typeof buildObservationSummary>[0] = {}) =>
      summary({ unallocatedShare: { days: 200, unallocated, registeredShareWithoutData: 0, unregisteredShare: 0, supplies: [], ...APPLIED_WINDOW }, ...overrides });

    test("UI-AGR-039: below −0,1 points it is a finding after the agreement's anomalies, stating by how much", () => {
      const findings = recommendationFindings(
        "plant-a",
        withUnattributed(-0.4748, {
          anomalies: [buildSharingAnomaly()],
          recommendations: [Recommendation.REVIEW_ANOMALIES],
        }),
      );

      expect(findings.map((finding) => finding.kind)).toEqual([Recommendation.REVIEW_ANOMALIES, "UNATTRIBUTED_PRODUCTION"]);
      expect(findings[1]).toEqual({
        kind: "UNATTRIBUTED_PRODUCTION",
        tone: "warning",
        title: "Reparto mayor que la producción",
        // The percentage's space is the non-breaking one the formatter writes.
        detail: "Los puntos reciben un 47,5\u00a0% más de lo que produce la planta.",
        link: { label: "Ver desglose", to: "/plants/plant-a/sharing-agreements/observed/agreement-a#produccion-no-atribuida" },
      });
    });

    test("UI-AGR-039: with no anomaly in the agreement, the finding still links to the breakdown", () => {
      const [finding] = recommendationFindings("plant-a", withUnattributed(-0.4748, { recommendations: [Recommendation.NONE] }));

      expect(finding.kind).toBe("UNATTRIBUTED_PRODUCTION");
      expect(finding.link?.label).toBe("Ver desglose");
    });

    test.each([-0.0005, -0.001, 0, 0.0099])("UI-AGR-039: %s is no finding", (unallocated) => {
      expect(recommendationFindings("plant-a", withUnattributed(unallocated, { recommendations: [Recommendation.NONE] }))).toEqual([]);
    });

    test("UI-AGR-039: an agreement without an unattributed production share has no such finding", () => {
      expect(recommendationFindings("plant-a", summary({ unallocatedShare: null, recommendations: [Recommendation.NONE] }))).toEqual([]);
    });
  });

  describe("not applied coefficients (#451)", () => {
    const counting = (notApplied: number) =>
      recommendationFindings(
        "plant-a",
        summary({
          recommendations: [Recommendation.REVIEW_ANOMALIES],
          anomalyCounts: buildSharingAnomalyCounts({ unknownCoefficient: 1, notApplied }),
        }),
      )[0];

    test("UI-AGR-043: one not applied coefficient is counted in the singular, after unknown coefficients", () => {
      expect(counting(1)).toMatchObject({ title: "2 anomalías", detail: "1 coeficiente no registrado · 1 coeficiente no aplicado" });
    });

    test("UI-AGR-043: several not applied coefficients are counted in the plural", () => {
      expect(counting(4)).toMatchObject({ title: "5 anomalías", detail: "1 coeficiente no registrado · 4 coeficientes no aplicados" });
    });

    test("UI-AGR-043: every anomaly type of the client has a label and a count wherever anomalies are counted", () => {
      const types = Object.values(SharingAnomalyResponseType);
      expect(ANOMALY_COUNT_ORDER.map(({ type }) => type).sort()).toEqual([...types].sort());
      expect(types.filter((type) => !ANOMALY_TYPE_LABEL[type])).toEqual([]);
      for (const { count } of ANOMALY_COUNT_ORDER) {
        const [finding] = recommendationFindings(
          "plant-a",
          summary({ recommendations: [Recommendation.REVIEW_ANOMALIES], anomalyCounts: buildSharingAnomalyCounts({ [count]: 2 }) }),
        );
        expect(finding.title, count).toBe("2 anomalías");
        expect(finding.detail, count).toMatch(/^2 \S/);
      }
    });

    test("UI-AGR-043: a not applied coefficient is labelled 'Coeficiente no aplicado'", () => {
      expect(ANOMALY_TYPE_LABEL[SharingAnomalyResponseType.NOT_APPLIED]).toBe("Coeficiente no aplicado");
    });
  });
});

describe("the unattributed production as a finding (#477)", () => {
  const point = (id: string) => buildSupplyReference({ id, code: `ES00310000000000${id}JN0F`, name: `Casa ${id}` });
  const findingOf = (share: Parameters<typeof buildUnallocatedShare>[0]) =>
    recommendationFindings(
      "plant-a",
      summary({ unallocatedShare: buildUnallocatedShare(share), recommendations: [Recommendation.REVIEW_ANOMALIES] }),
    ).filter((finding) => finding.kind === "UNATTRIBUTED_PRODUCTION");

  test("UI-AGR-039: at 1,6 % with 2,3 % without data, it sums up the backend's breakdown and links to it", () => {
    const findings = findingOf({
      supplies: [
        buildUnallocatedSupply({ supply: point("01"), shareWithoutData: 0.015 }),
        buildUnallocatedSupply({ supply: point("02"), shareWithoutData: 0.008, deviation: 0.004 }),
        buildUnallocatedSupply({ supply: point("03"), deviation: 0.003 }),
      ],
    });

    expect(findings).toEqual([
      {
        kind: "UNATTRIBUTED_PRODUCTION",
        tone: "neutral",
        title: "Producción no atribuida",
        detail: "1,6\u00a0% de la producción no llegó a ningún punto con datos: 2,3 pp por puntos sin datos y −0,7 pp de lo que faltó o sobró a los puntos con datos.",
        link: { label: "Ver desglose", to: "/plants/plant-a/sharing-agreements/observed/agreement-a#produccion-no-atribuida" },
      },
    ]);
  });

  test("UI-AGR-039: at 0,4 % with 0,6 % without data, there is none", () => {
    expect(
      findingOf({
        supplies: [
          buildUnallocatedSupply({ supply: point("01"), shareWithoutData: 0.006 }),
          buildUnallocatedSupply({ supply: point("02"), deviation: 0.002 }),
        ],
      }),
    ).toEqual([]);
  });

  test("UI-AGR-039: the share not registered or not observable is its own part of the sentence, so it adds up", () => {
    const [finding] = findingOf({
      unregisteredShare: 0.02,
      supplies: [
        buildUnallocatedSupply({ supply: point("01"), shareWithoutData: 0.005 }),
        buildUnallocatedSupply({ supply: point("02"), deviation: -0.001 }),
      ],
    });

    // 2,6 % = 0,5 points without data + 0,1 points received less + 2,0 points not registered.
    expect(finding.detail).toBe(
      "2,6\u00a0% de la producción no llegó a ningún punto con datos: 0,5 pp por puntos sin datos y +0,1 pp de lo que faltó o sobró a los puntos con datos y +2,0 pp sin registrar o no observable.",
    );
  });

  test("UI-AGR-039: 1 point of unattributed production alone is enough, and just under it is not", () => {
    expect(findingOf({ unregisteredShare: 0.01 })).toHaveLength(1);
    expect(findingOf({ unregisteredShare: 0.009999 })).toEqual([]);
  });

  test("UI-AGR-039: 1 point without data alone is enough, though the total stays under it", () => {
    const findings = findingOf({
      supplies: [
        buildUnallocatedSupply({ supply: point("01"), shareWithoutData: 0.01 }),
        buildUnallocatedSupply({ supply: point("02"), deviation: 0.008 }),
      ],
    });

    expect(findings).toHaveLength(1);
    expect(findings[0].detail).toMatch(/^0,2\u00a0% de la producción/);
  });

  test("UI-AGR-039: an impossible value is always one finding, the impossible one, after the dates, with no second one for the same figure", () => {
    const findings = recommendationFindings(
      "plant-a",
      summary({
        unallocatedShare: buildUnallocatedShare({
          supplies: [
            buildUnallocatedSupply({ supply: point("01"), shareWithoutData: 0.03 }),
            buildUnallocatedSupply({ supply: point("02"), deviation: 0.5048 }),
          ],
        }),
        recommendations: [Recommendation.SET_DATES],
      }),
    );

    expect(findings.map((finding) => finding.title)).toEqual([
      "Fechas distintas de las registradas",
      "Reparto mayor que la producción",
    ]);
    expect(findings[1]).toMatchObject({ tone: "warning", detail: "Los puntos reciben un 47,5\u00a0% más de lo que produce la planta." });
  });

  test("UI-AGR-039: an impossible value takes the breakdown's place, after the dates and the anomalies the backend returned first", () => {
    const findings = recommendationFindings(
      "plant-a",
      summary({
        unallocatedShare: buildUnallocatedShare({ unallocated: -0.4748 }),
        anomalyCounts: buildSharingAnomalyCounts({ reverted: 2 }),
        recommendations: [Recommendation.REVIEW_ANOMALIES, Recommendation.SET_DATES],
      }),
    );

    expect(findings.map((finding) => finding.kind)).toEqual([
      Recommendation.SET_DATES,
      Recommendation.REVIEW_ANOMALIES,
      "UNATTRIBUTED_PRODUCTION",
    ]);
    expect(findings[2]).toMatchObject({ tone: "warning", title: "Reparto mayor que la producción" });
  });
});
