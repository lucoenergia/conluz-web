import { describe, expect, test } from "vitest";
import { buildObservationSummary } from "../../../test/fixtures";
import {
  betaMatches,
  formatAgreementApplication,
  formatAnomalyDetail,
  formatAnomalyEnd,
  formatBeta,
  formatDataRange,
  formatDataRangeInSentence,
  formatMeasurableDays,
  formatWindow,
  formatObservedDate,
  formatPoints,
  formatProductionShare,
  formatRegisteredPeriod,
  formatSignedPoints,
} from "./observedSharingFormat";

// Intl writes a no-break space between the figure and the percent sign.
const percent = (text: string) => text.replace(" %", "\u00a0%");

describe("observed sharing formatting", () => {
  test("UI-AGR-025: a data range is written in words", () => {
    expect(formatDataRange("2023-04-01", "2026-10-31")).toBe("Del 1 abr 2023 al 31 oct 2026");
    expect(formatDataRangeInSentence("2023-04-01", "2026-10-31")).toBe("del 1 abr 2023 al 31 oct 2026");
  });

  test("UI-AGR-025: a registered period ends on its exclusive end, is in progress while open, and has no date before it starts", () => {
    expect(formatRegisteredPeriod("2025-03-01", "2026-01-01")).toBe("01/03/2025 – 01/01/2026");
    expect(formatRegisteredPeriod("2025-03-01", null)).toBe("01/03/2025 – en curso");
    expect(formatRegisteredPeriod(null, null)).toBe("Sin fecha");
  });

  test("UI-AGR-025: an observed date is one day when known, a range when not, and 'o antes' when the data starts on it", () => {
    expect(formatObservedDate({ from: "2025-03-01", to: "2025-03-01" })).toBe("01/03/2025");
    expect(formatObservedDate({ from: "2025-02-26", to: "2025-03-04" })).toBe("Entre el 26/02/2025 y el 04/03/2025");
    expect(formatObservedDate({ from: null, to: "2023-04-01" })).toBe("01/04/2023 o antes");
  });

  test("UI-AGR-025: an anomaly lasting to the end of the data is 'en curso'", () => {
    expect(formatAnomalyEnd(null)).toBe("en curso");
    expect(formatAnomalyEnd("2025-06-30")).toBe("30/06/2025");
  });

  test("UI-AGR-026: a β is a percentage with 4 decimals, and '—' when the analysis gave none", () => {
    expect(formatBeta(0.0315)).toBe(percent("3,1500 %"));
    expect(formatBeta(0.041234)).toBe(percent("4,1234 %"));
    expect(formatBeta(null)).toBe("—");
  });

  test("UI-AGR-026: an observed β within ±0.1 percentage points of the registered one counts as equal", () => {
    expect(betaMatches(0.0315, 0.0315)).toBe(true);
    expect(betaMatches(0.0325, 0.0315)).toBe(true);
    expect(betaMatches(0.0305, 0.0315)).toBe(true);
    expect(betaMatches(0.032501, 0.0315)).toBe(false);
    expect(betaMatches(0.030499, 0.0315)).toBe(false);
  });

  test("UI-AGR-024: an anomaly's detail is its expected and observed β and the measurable days it rests on", () => {
    expect(formatAnomalyDetail({ type: "UNKNOWN_COEFFICIENT", end: null, expectedBeta: 0.0315, observedBeta: 0.0412, observedValidDays: 21 }, null, true)).toBe(
      percent("β esperada 3,1500 % · β observada 4,1200 % · 21 días medibles").replace(" %", "\u00a0%"),
    );
    expect(formatAnomalyDetail({ type: "UNKNOWN_COEFFICIENT", end: null, expectedBeta: null, observedBeta: 0.0412, observedValidDays: 1 }, null, true)).toBe(
      percent("β observada 4,1200 % · 1 día medible"),
    );
  });

  test("UI-AGR-024: an anomaly attributed to no agreement says 'Sin acuerdo aplicado' where its expected β would be", () => {
    expect(formatAnomalyDetail({ type: "ENERGY_OUTSIDE_AGREEMENT", end: null, expectedBeta: null, observedBeta: 0.02, observedValidDays: 30 }, null, false)).toBe(
      percent("Sin acuerdo aplicado · β observada 2,0000 % · 30 días medibles").replace(" %", "\u00a0%"),
    );
    expect(formatAnomalyDetail({ type: "UNKNOWN_COEFFICIENT", end: null, expectedBeta: null, observedBeta: 0.0412, observedValidDays: 1 }, null, false)).toBe(
      percent("Sin acuerdo aplicado · β observada 4,1200 % · 1 día medible").replace(" %", "\u00a0%"),
    );
  });

  test("UI-AGR-023: an agreement's application reads its most frequent observed date, or why there is none", () => {
    const application = (overrides: Parameters<typeof buildObservationSummary>[0]) =>
      formatAgreementApplication(buildObservationSummary(overrides));

    expect(application({ mostFrequentObservedDate: { from: "2025-03-01", to: "2025-03-01" } })).toBe(
      "Aplicado desde 01/03/2025",
    );
    expect(application({ mostFrequentObservedDate: { from: null, to: "2023-04-01" } })).toBe(
      "Aplicado el 01/04/2023 o antes",
    );
    expect(application({ mostFrequentObservedDate: { from: "2025-02-26", to: "2025-03-04" } })).toBe(
      "Entre el 26/02/2025 y el 04/03/2025",
    );
    expect(application({ distributorFileSentOn: "2026-10-15" })).toBe("Pendiente de aplicar · enviado el 15/10/2026");
    expect(application({})).toBe("Sin observar");
  });
});

describe("a row's measurable days", () => {
  test("UI-AGR-042: N de M, both from the row, for a coefficient and a leaving row", () => {
    expect(formatMeasurableDays({ status: "APPLIED_SAME_DATE", observedValidDays: 426, windowDays: 426 })).toBe("426 de 426");
    expect(formatMeasurableDays({ status: "NO_DATA", observedValidDays: 0, windowDays: 335 })).toBe("0 de 335");
  });

  test("UI-AGR-042: none for a NOT_OBSERVABLE row", () => {
    expect(formatMeasurableDays({ status: "NOT_OBSERVABLE", observedValidDays: 0, windowDays: 0 })).toBeNull();
  });
});

describe("a figure's window", () => {
  test("UI-AGR-042: 'del DD/MM/AAAA al DD/MM/AAAA', both days the backend's", () => {
    expect(formatWindow("2025-01-09", "2026-10-31")).toBe("del 09/01/2025 al 31/10/2026");
  });

  test("UI-AGR-042: none without dates", () => {
    expect(formatWindow(null, null)).toBeNull();
  });
});

describe("the evidence of an early or late application (#477)", () => {
  const LEGAL = "2025-01-01";
  const late = { type: "APPLIED_LATE", expectedBeta: 0.041667, observedBeta: 0.0308, observedValidDays: 89 } as const;

  test("UI-AGR-024: a late one with an end states the legal activation date and what the supply received until then", () => {
    const detail = formatAnomalyDetail({ ...late, end: "2025-11-30" }, LEGAL, true);

    expect(detail).toBe(
      percent(
        "Debía aplicarse desde el 01/01/2025 (Orden TED/1247/2021). Hasta el 30/11/2025 recibió aproximadamente un 3,08 % en lugar del 4,1667 % comunicado · 89 días medibles.",
      ).replace(" %", "\u00a0%"),
    );
    expect(detail).not.toMatch(/se aplicó el/);
  });

  test("UI-AGR-024: a late one without an end says the supply still has not received its value", () => {
    expect(formatAnomalyDetail({ ...late, end: null }, LEGAL, true)).toBe(
      percent(
        "Debía aplicarse desde el 01/01/2025 y sigue sin aplicarse: recibe aproximadamente un 3,08 % en lugar del 4,1667 % comunicado · 89 días medibles.",
      ).replace(" %", "\u00a0%"),
    );
  });

  test("UI-AGR-024: a late leaving (expected β 0) says the supply had to leave the sharing, and what it kept receiving until its end", () => {
    const detail = formatAnomalyDetail({ ...late, expectedBeta: 0, end: "2025-11-30" }, LEGAL, true);

    expect(detail).toBe(
      "Debía salir del reparto desde el 01/01/2025 (Orden TED/1247/2021). Hasta el 30/11/2025 siguió recibiendo aproximadamente un 3,08\u00a0% · 89 días medibles.",
    );
    expect(detail).not.toMatch(/aplicarse|comunicado/);
  });

  test("UI-AGR-024: a late leaving without an end says the supply still receives a share", () => {
    expect(formatAnomalyDetail({ ...late, expectedBeta: 0, end: null, observedValidDays: 1 }, LEGAL, true)).toBe(
      "Debía salir del reparto desde el 01/01/2025 y sigue recibiendo aproximadamente un 3,08\u00a0% · 1 día medible.",
    );
  });

  test("UI-AGR-024: an early one says it was applied before the legal activation date, asks to check the sent date, and never says when", () => {
    const detail = formatAnomalyDetail(
      { type: "APPLIED_EARLY", end: "2024-12-31", expectedBeta: 0.041667, observedBeta: 0.041667, observedValidDays: 1 },
      LEGAL,
      true,
    );

    expect(detail).toBe(
      "Se aplicó antes del 01/01/2025, fecha desde la que debía aplicarse. Revisa que la fecha de envío registrada sea correcta · 1 día medible.",
    );
    expect(detail).not.toContain("31/12/2024");
  });

  test("UI-AGR-024: without a legal activation date both keep the generic evidence, and so does any other type with one", () => {
    const generic = percent("β esperada 4,1667 % · β observada 3,0800 % · 89 días medibles").replace(" %", "\u00a0%");

    expect(formatAnomalyDetail({ ...late, end: "2025-11-30" }, null, true)).toBe(generic);
    expect(formatAnomalyDetail({ ...late, type: "APPLIED_EARLY", end: null }, null, true)).toBe(generic);
    expect(formatAnomalyDetail({ ...late, type: "REVERTED", end: null }, LEGAL, true)).toBe(generic);
  });
});

describe("the parts of the production (#477)", () => {
  test("UI-AGR-026: points and shares have one decimal, a negative one a real minus sign, and a rounded zero none", () => {
    expect(formatSignedPoints(-7_000)).toBe("−0,7 pp");
    expect(formatSignedPoints(20_000)).toBe("+2,0 pp");
    expect(formatSignedPoints(-300)).toBe("0,0 pp");
    expect(formatPoints(23_000)).toBe("2,3 pp");
    expect(formatProductionShare(-0.4748)).toBe("−47,5\u00a0%");
    expect(formatProductionShare(0.016)).toBe("1,6\u00a0%");
  });
});
