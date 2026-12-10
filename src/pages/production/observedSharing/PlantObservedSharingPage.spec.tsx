import "@testing-library/jest-dom";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { act, cleanup, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Route, Routes } from "react-router";
import { renderWithProviders } from "../../../test/renderWithProviders";
import { query } from "../../../test/queryState";
import { apiError } from "../../../test/apiError";
import { declaredStyle } from "../../../test/declaredStyle";
import { colors } from "../../../theme/tokens";
import { useGetPlantById, type getPlantById } from "../../../api/plants/plants";
import {
  useGetPlantSharingObservation,
  type getPlantSharingObservation,
} from "../../../api/sharing-agreements/sharing-agreements";
import {
  SharingAgreementObservationSummaryResponseRecommendationsItem as Recommendation,
  SharingAgreementReferenceResponseStatus,
  SharingAnomalyResponseType,
  type PlantSharingObservationResponse,
} from "../../../api/models";
import {
  buildObservationAnalysis,
  buildObservationStatusCounts,
  buildObservationSummary,
  buildPlant,
  buildPlantCapabilities,
  buildPlantSharingObservation,
  buildSharingAgreementReference,
  buildSharingAnomaly,
  buildSharingAnomalyCounts,
  buildSupplyDataGap,
  buildUnallocatedShare,
  buildUnallocatedSupply,
} from "../../../test/fixtures";
import { stubViewport } from "../../../test/overlay";
import { overlayHistorySettled } from "../../../components/ResponsiveOverlay/overlayHistory";
import { customInstance } from "../../../http/custom-instance";
import { PlantObservedSharingPage } from "./PlantObservedSharingPage";

/** The agreement's applied window, which a share's figures are computed over. */
const APPLIED_WINDOW = { from: "2025-03-01", to: "2026-04-26" };

vi.mock(import("../../../api/plants/plants"), async (importOriginal) => ({
  ...(await importOriginal()),
  useGetPlantById: vi.fn(),
}));

// Every generated request goes through it: the claim text must make none (UI-AGR-046).
vi.mock(import("../../../http/custom-instance"), async (importOriginal) => ({
  ...(await importOriginal()),
  customInstance: vi.fn(),
}));

vi.mock(import("../../../api/sharing-agreements/sharing-agreements"), async (importOriginal) => ({
  ...(await importOriginal()),
  useGetPlantSharingObservation: vi.fn(),
}));

const COMMUNITY_ID = "community-a";
const PLANT_ID = "plant-a";

const supply = (id: string, name: string) => ({ id, code: `ES0031000000000${id}JN0F`, name });
const NORTE = supply("001", "Casa Norte");
const SUR = supply("002", "Casa Sur");
const ESTE = supply("003", "Casa Este");
const OESTE = supply("004", "Casa Oeste");
const TALLER = supply("005", "Taller");

function plantFixture(canReadSupply = false) {
  return buildPlant({
    id: PLANT_ID,
    name: "Planta Solar Norte",
    community: { id: COMMUNITY_ID },
    supply: supply("900", "Punto de la planta"),
    capabilities: buildPlantCapabilities({ canRead: true, canListSharingAgreements: true, canReadSupply }),
  });
}

// Three agreements, in the order the analysis returns them (not by date), with
// anomalies on two supplies of one of them and one attributed to none.
const INITIAL = buildObservationSummary({
  sharingAgreement: buildSharingAgreementReference({
    id: "initial",
    name: "Reparto inicial 2023",
    status: SharingAgreementReferenceResponseStatus.SUPERSEDED,
  }),
  distributorFileSentOn: "2023-03-15",
  mostFrequentObservedDate: { from: null, to: "2023-04-01" },
  coefficientStatusCounts: buildObservationStatusCounts({ appliedSameDate: 3 }),
  unallocatedShare: { days: 400, unallocated: 0.004, registeredShareWithoutData: 0, unregisteredShare: 0.004, supplies: [], ...APPLIED_WINDOW },
  recommendations: [Recommendation.NONE],
});

const REVISED = buildObservationSummary({
  sharingAgreement: buildSharingAgreementReference({
    id: "revised",
    name: "Reparto 2025",
    status: SharingAgreementReferenceResponseStatus.SUPERSEDED,
  }),
  distributorFileSentOn: "2025-02-10",
  mostFrequentObservedDate: { from: "2025-02-26", to: "2025-03-04" },
  coefficientStatusCounts: buildObservationStatusCounts({ appliedSameDate: 1, appliedDifferentDate: 2, noData: 1 }),
  leavingStatusCounts: buildObservationStatusCounts({ appliedSameDate: 1, appliedDifferentDate: 1 }),
  anomalies: [
    buildSharingAnomaly({
      id: "a-norte",
      supply: NORTE,
      type: SharingAnomalyResponseType.UNKNOWN_COEFFICIENT,
      start: { from: "2025-05-01", to: "2025-05-01" },
      end: "2025-06-30",
      observedBeta: 0.0305,
      observedValidDays: 21,
    }),
    buildSharingAnomaly({
      id: "a-sur",
      supply: SUR,
      type: SharingAnomalyResponseType.REVERTED,
      start: { from: null, to: "2025-03-01" },
      end: null,
      observedBeta: 0.0412,
      observedValidDays: 1,
    }),
  ],
  anomalyCounts: buildSharingAnomalyCounts({ unknownCoefficient: 1, reverted: 1 }),
  // 6,7 %: 3,0 points without data (Casa Oeste) and 3,7 points not registered.
  unallocatedShare: {
    days: 200,
    unallocated: 0.067,
    registeredShareWithoutData: 0.03,
    unregisteredShare: 0.037,
    supplies: [{ supply: OESTE, registeredBeta: 0.03, shareWithoutData: 0.03, deviation: 0, daysWithoutData: 200 }],
    ...APPLIED_WINDOW,
  },
  recommendations: [Recommendation.SET_DATES, Recommendation.REVIEW_ANOMALIES],
});

const CURRENT = buildObservationSummary({
  sharingAgreement: buildSharingAgreementReference({
    id: "current",
    name: "Reparto 2026",
    status: SharingAgreementReferenceResponseStatus.PUBLISHED,
  }),
  distributorFileSentOn: null,
  mostFrequentObservedDate: null,
  coefficientStatusCounts: buildObservationStatusCounts({ notObserved: 4 }),
  unallocatedShare: null,
  recommendations: [Recommendation.DEACTIVATE],
});

function observationFixture(overrides: Partial<PlantSharingObservationResponse> = {}): PlantSharingObservationResponse {
  return buildPlantSharingObservation({
    analysis: buildObservationAnalysis({
      analysedFrom: "2023-04-01",
      analysedTo: "2026-10-31",
      suppliesWithValidDays: [NORTE, SUR, ESTE],
      suppliesWithoutValidDays: [OESTE],
      notComputableSupplies: [TALLER],
    }),
    sharingAgreements: [REVISED, INITIAL, CURRENT],
    unattributedAnomalies: [
      buildSharingAnomaly({
        id: "a-este",
        supply: ESTE,
        type: SharingAnomalyResponseType.ENERGY_OUTSIDE_AGREEMENT,
        start: { from: "2024-01-01", to: "2024-01-01" },
        end: "2024-01-31",
        observedBeta: 0.02,
        observedValidDays: 30,
      }),
    ],
    ...overrides,
  });
}

function renderPage({
  plant = query.success<typeof getPlantById>(plantFixture()),
  observation = query.success<typeof getPlantSharingObservation>(observationFixture()),
  activeCommunityId = COMMUNITY_ID,
}: {
  plant?: ReturnType<typeof useGetPlantById>;
  observation?: ReturnType<typeof useGetPlantSharingObservation>;
  activeCommunityId?: string;
} = {}) {
  vi.mocked(useGetPlantById).mockReturnValue(plant);
  vi.mocked(useGetPlantSharingObservation).mockReturnValue(observation);
  return renderWithProviders(
    <Routes>
      <Route path="/plants/:plantId/sharing-agreements/observed" element={<PlantObservedSharingPage />} />
    </Routes>,
    { route: `/plants/${PLANT_ID}/sharing-agreements/observed`, activeCommunityId },
  );
}

const cards = () => screen.getAllByRole("article");
const card = (name: string) => screen.getByRole("article", { name });

beforeEach(() => {
  vi.clearAllMocks();
});

describe("PlantObservedSharingPage", () => {
  test("UI-AGR-023: shows one card per agreement, in the order the analysis returned them", () => {
    renderPage();

    expect(cards().map((article) => within(article).getAllByRole("link")[0].textContent)).toEqual([
      "Reparto 2025",
      "Reparto inicial 2023",
      "Reparto 2026",
    ]);
  });

  test("UI-AGR-023: a card shows the sent date, the application, the status, leaving and anomaly counts", () => {
    renderPage();
    const revised = card("Reparto 2025");

    expect(within(revised).getByText("Fichero enviado el 10/02/2025")).toBeInTheDocument();
    expect(within(revised).getByText("Entre el 26/02/2025 y el 04/03/2025")).toBeInTheDocument();
    const counts = within(revised).getAllByRole("listitem").map((item) => item.textContent);
    expect(counts).toEqual(
      expect.arrayContaining([
        "1 Aplicado · misma fecha",
        "2 Aplicado · otra fecha",
        "0 Pendiente",
        "0 No distinguible",
        "0 Sin observar",
        "1 Sin datos de Datadis",
        "1 Coeficiente no registrado",
        "1 Vuelve a un coeficiente anterior",
      ]),
    );
    expect(within(revised).getByText("Salen del reparto: 2 · 1 con fecha distinta")).toBeInTheDocument();
    expect(within(revised).getByText("Anomalías · 2")).toBeInTheDocument();
  });

  test("UI-AGR-023: a card with nothing observed says so, and leaves out the leaving and anomaly figures it has none of", () => {
    renderPage();
    const current = card("Reparto 2026");

    expect(within(current).getByText("Fichero enviado: sin registrar")).toBeInTheDocument();
    // The counts list "Sin observar" too; this is the application line.
    expect(within(current).getByText("Sin observar", { ignore: "li *" })).toBeInTheDocument();
    expect(within(current).getByText("Sin anomalías")).toBeInTheDocument();
    expect(within(current).queryByText(/^Salen del reparto/)).not.toBeInTheDocument();
  });

  test("UI-AGR-023: a card whose agreement is pending shows when its file was sent", () => {
    const pending = buildObservationSummary({
      sharingAgreement: buildSharingAgreementReference({ id: "pending", name: "Reparto 2027" }),
      distributorFileSentOn: "2026-10-15",
      coefficientStatusCounts: buildObservationStatusCounts({ pendingApplication: 4 }),
    });
    renderPage({
      observation: query.success<typeof getPlantSharingObservation>(observationFixture({ sharingAgreements: [pending] })),
    });

    expect(within(card("Reparto 2027")).getByText("Pendiente de aplicar · enviado el 15/10/2026")).toBeInTheDocument();
  });

  test("UI-AGR-023: an agreement in force shows its status chip", () => {
    renderPage();

    expect(within(card("Reparto 2026")).getByText("Vigente")).toBeInTheDocument();
    expect(within(card("Reparto 2025")).getByText("Histórico")).toBeInTheDocument();
  });

  test("UI-AGR-023, UI-AGR-039: every recommendation shows as a finding, in the order of the agreement page's sections, with its detail and its link", () => {
    renderPage();
    const findings = (name: string) =>
      within(within(card(name)).getByText("Qué revisar").nextElementSibling as HTMLElement).getAllByRole("listitem");

    const revised = findings("Reparto 2025");
    expect(revised.map((item) => item.textContent)).toEqual([
      "Fechas distintas de las registradas2 aplicados en otra fecha · 1 salida en otra fechaFijar fechas",
      "2 anomalías1 coeficiente no registrado · 1 vuelve a un coeficiente anteriorVer anomalías",
      "Producción no atribuida6,7\u00a0% de la producción no llegó a ningún punto con datos: 3,0 pp por puntos sin datos y 0,0 pp de lo que faltó o sobró a los puntos con datos y +3,7 pp sin registrar o no observable.Ver desglose",
    ]);
    expect(within(revised[1]).getByRole("link", { name: "Ver anomalías" })).toHaveAttribute(
      "href",
      `/plants/${PLANT_ID}/sharing-agreements/observed/revised#anomalias`,
    );

    const current = findings("Reparto 2026");
    expect(current.map((item) => item.textContent)).toEqual([
      "Sin aplicación observadaNo se observa ningún coeficiente y no consta fecha de envío.Ir a desactivar",
    ]);
    expect(within(current[0]).getByRole("link", { name: "Ir a desactivar" })).toHaveAttribute(
      "href",
      `/plants/${PLANT_ID}/sharing-agreements/current`,
    );
  });

  test("UI-AGR-023: an agreement with nothing to review shows no finding, and no chip states one", () => {
    renderPage();
    const initial = card("Reparto inicial 2023");

    expect(within(initial).queryByText("Qué revisar")).not.toBeInTheDocument();
    expect(within(initial).queryByText(/Ninguna/)).not.toBeInTheDocument();
    for (const label of ["Fijar fechas", "Desactivar", "Revisar anomalías"]) {
      expect(within(initial).queryByText(label)).not.toBeInTheDocument();
    }
  });

  // The finding leads to the set-dates flow, prefilled from this observation (#419).
  test("UI-AGR-023: dates different from the registered ones link to 'Fijar fechas'", () => {
    renderPage();
    const revised = card("Reparto 2025");

    expect(within(revised).getAllByRole("link").map((link) => link.textContent)).toEqual([
      "Reparto 2025",
      "Fijar fechas",
      "Ver anomalías",
      "Ver desglose",
    ]);
    expect(within(revised).queryByRole("button")).not.toBeInTheDocument();
  });

  test("UI-AGR-023: the header counts every agreement with a recommendation, 'Fijar fechas' included, as to review", async () => {
    // One agreement recommends only "Fijar fechas", one nothing, one "Desactivar".
    renderPage({
      observation: query.success<typeof getPlantSharingObservation>(
        observationFixture({
          sharingAgreements: [
            { ...INITIAL, recommendations: [Recommendation.SET_DATES] },
            { ...REVISED, recommendations: [Recommendation.NONE] },
            CURRENT,
          ],
        }),
      ),
    });

    expect(screen.getByText("Del 1 abr 2023 al 31 oct 2026")).toBeInTheDocument();
    expect(screen.getByText("3 de 4")).toBeInTheDocument();
    await userEvent.setup().click(screen.getByRole("button", { name: /más/i }));
    expect(screen.getByText("2 de 3")).toBeInTheDocument();
  });

  test("UI-AGR-024: the anomalies attributed to no agreement are grouped by supply, under no agreement heading", () => {
    renderPage();
    const section = screen.getByRole("region", { name: "Anomalías sin acuerdo" });

    expect(within(section).getAllByRole("heading", { level: 3 }).map((heading) => heading.textContent)).toEqual([
      expect.stringContaining("Casa Este"),
    ]);
    expect(within(section).queryByText("Sin acuerdo atribuido")).not.toBeInTheDocument();
    expect(within(section).queryByText("Reparto 2025")).not.toBeInTheDocument();
  });

  test("UI-AGR-024: each supply's anomalies show their type, start, end and the β the backend observed", () => {
    renderPage();
    const section = screen.getByRole("region", { name: "Anomalías sin acuerdo" });

    expect(within(section).getByRole("button", { name: /Casa Este.*1 anomalía/ })).toHaveAttribute("aria-expanded", "false");
    // Collapsed on this page, so the rows are reached with hidden: true.
    expect(within(section).getByRole("row", { name: /Recibe energía fuera del acuerdo/, hidden: true })).toHaveTextContent(
      "Recibe energía fuera del acuerdo01/01/202431/01/2024Sin acuerdo aplicado · β observada 2,0000 % · 30 días medibles",
    );
  });

  test("names each supply's anomaly region after its supply (#418)", () => {
    renderPage({
      observation: query.success<typeof getPlantSharingObservation>(
        observationFixture({
          unattributedAnomalies: [
            buildSharingAnomaly({ id: "u-norte", supply: NORTE, type: SharingAnomalyResponseType.UNKNOWN_COEFFICIENT }),
            buildSharingAnomaly({ id: "u-sur", supply: SUR, type: SharingAnomalyResponseType.ENERGY_OUTSIDE_AGREEMENT }),
          ],
        }),
      ),
    });
    const section = screen.getByRole("region", { name: "Anomalías sin acuerdo" });

    // Collapsed on this page, so the regions are reached with hidden: true.
    const norte = within(section).getByRole("region", { name: /^Casa Norte/, hidden: true });
    expect(within(norte).getByRole("row", { name: /Coeficiente no registrado/, hidden: true })).toBeInTheDocument();
    expect(within(section).getByRole("button", { name: /^Casa Norte/ })).toHaveAttribute("aria-controls", norte.id);

    const sur = within(section).getByRole("region", { name: /^Casa Sur/, hidden: true });
    expect(sur.id).not.toBe(norte.id);
    expect(within(sur).getByRole("row", { name: /Recibe energía fuera del acuerdo/, hidden: true })).toBeInTheDocument();
  });

  test("UI-AGR-028: supplies without data are named in the notice, and each not computable row says only 'No calculable'", () => {
    renderPage();

    expect(screen.getByRole("note")).toHaveTextContent(
      "Datos de Datadis del 1 abr 2023 al 31 oct 2026. 1 punto sin datos de Datadis: Casa Oeste. Su parte aparece como «producción no atribuida».",
    );
    const notComputable = screen.getByRole("region", { name: "No calculables" });
    expect(within(notComputable).getByRole("row", { name: /Taller/ })).toHaveTextContent(`Taller${TALLER.code}No calculable`);
  });

  test("UI-AGR-029: no text sets an order of work, proposes a coefficient or speaks of real time", () => {
    renderPage();
    const text = document.body.textContent ?? "";

    for (const phrase of ["primero", "después", "a continuación", "siguiente paso", "tiempo real", "en directo", "nuevo coeficiente", "te proponemos"]) {
      expect(text.toLowerCase()).not.toContain(phrase);
    }
    // Statements about what Conluz does with coefficients, removed with the findings layout.
    expect(text).not.toContain("Conluz no corrige coeficientes.");
    expect(text).not.toContain("Conluz no propone coeficientes: revisa el acuerdo o el fichero enviado.");
  });

  test("UI-AGR-023: 'Anomalías sin acuerdo' says, under its heading, why its anomalies are there and not on an agreement's page", () => {
    renderPage();

    expect(within(screen.getByRole("region", { name: "Anomalías sin acuerdo" })).getByText(/^Estas anomalías empiezan/)).toHaveTextContent(
      /^Estas anomalías empiezan antes de que Datadis muestre aplicado ningún acuerdo de reparto para su punto de suministro, así que no se pueden asignar a ninguno\. Por eso aparecen aquí y no en la página de un acuerdo\. Las anomalías de cada acuerdo están en la página de ese acuerdo\.$/,
    );
  });

  test("says the analysis found nothing to look at when no agreement needs review and there is no anomaly", () => {
    renderPage({
      observation: query.success<typeof getPlantSharingObservation>(
        observationFixture({ sharingAgreements: [INITIAL], unattributedAnomalies: [] }),
      ),
    });

    expect(screen.getByRole("note")).toHaveTextContent("Todo aplicado, sin anomalías.");
    expect(screen.queryByRole("region", { name: /^Anomalías/ })).not.toBeInTheDocument();
  });

  test("shows its progress while the analysis computes, with no figure", () => {
    renderPage({ observation: query.loading() });

    expect(screen.getByText("Calculando el reparto observado…")).toBeInTheDocument();
    expect(screen.getByRole("progressbar")).toBeInTheDocument();
    expect(screen.queryByText("Periodo analizado")).not.toBeInTheDocument();
    expect(screen.queryByRole("article")).not.toBeInTheDocument();
  });

  test("blocks the view, with no agreement and no recommendation, when the plant supply has no data", () => {
    renderPage({
      plant: query.success<typeof getPlantById>(plantFixture(true)),
      observation: query.success<typeof getPlantSharingObservation>(
        observationFixture({
          analysis: buildObservationAnalysis({ computable: false, analysedFrom: null, analysedTo: null, notComputableReason: "PLANT_SUPPLY_WITHOUT_DATA" }),
          sharingAgreements: [{ ...CURRENT, recommendations: [] }],
          unattributedAnomalies: [],
        }),
      ),
    });

    expect(screen.getByRole("heading", { name: "No se puede calcular el reparto observado" })).toBeInTheDocument();
    expect(screen.queryByRole("article")).not.toBeInTheDocument();
    // Nothing was analysed, so the header has no figure to give.
    expect(screen.getByText("Puntos con datos").nextElementSibling).toHaveTextContent(/^—$/);
    expect(screen.queryByText("Qué revisar")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ver el punto de la planta" })).toHaveAttribute("href", "/supply-points/900");
  });

  test("offers no way to the plant supply when the caller may not read it", () => {
    renderPage({
      observation: query.success<typeof getPlantSharingObservation>(
        observationFixture({ analysis: buildObservationAnalysis({ computable: false, analysedFrom: null, analysedTo: null }) }),
      ),
    });

    expect(screen.getByRole("heading", { name: "No se puede calcular el reparto observado" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Ver el punto de la planta" })).not.toBeInTheDocument();
  });

  test("offers a retry when the analysis fails to load", async () => {
    const refetch = vi.fn();
    renderPage({ observation: { ...query.error(apiError(500)), refetch } });

    expect(screen.getByText("No se pudo cargar el reparto observado.")).toBeInTheDocument();
    await userEvent.setup().click(screen.getByRole("button", { name: "Reintentar" }));
    expect(refetch).toHaveBeenCalled();
  });

  test("asks for the analysis only once the plant is known to be in the active community", () => {
    renderPage({ activeCommunityId: "community-b", observation: query.disabled() });

    expect(screen.getByText("Planta no encontrada")).toBeInTheDocument();
    expect(useGetPlantSharingObservation).toHaveBeenCalledWith(
      PLANT_ID,
      expect.objectContaining({ query: expect.objectContaining({ enabled: false }) }),
    );
  });

  test("UI-AGR-023: each count comes before its label, in tabular figures, and a zero one reads in the secondary text colour", () => {
    renderPage();
    const items = within(card("Reparto 2025")).getAllByRole("listitem");
    const item = (label: string) => items.find((element) => element.textContent?.endsWith(` ${label}`))!;

    for (const label of ["Aplicado · otra fecha", "Pendiente", "Vuelve a un coeficiente anterior"]) {
      const count = item(label).firstElementChild!;
      expect(count.textContent).toMatch(/^\d+$/);
      expect(declaredStyle(count)["font-variant-numeric"]).toBe("tabular-nums");
    }
    expect(declaredStyle(item("Pendiente")).color).toBe(colors.text.secondary);
    expect(declaredStyle(item("Aplicado · otra fecha")).color).toBe(colors.text.body);
    expect(declaredStyle(item("Vuelve a un coeficiente anterior")).color).toBe(colors.text.body);
  });

  test("UI-AGR-024: no text speaks of valid days: the days a figure rests on are measurable", () => {
    renderPage();

    expect(document.body.textContent).not.toMatch(/válid/i);
    expect(screen.getAllByText(/días? medibles?$/).length).toBeGreaterThan(0);
  });

  test("UI-AGR-028: 'No calculables' says once, under its title, why its supplies are left out", () => {
    renderPage();
    const notComputable = screen.getByRole("region", { name: "No calculables" });

    expect(
      within(notComputable).getByText(
        "Tienen coeficiente en esta planta y en otra. Datadis da su energía total y no se puede separar la parte de cada planta, así que quedan fuera del análisis.",
      ),
    ).toBeInTheDocument();
    expect(within(notComputable).getByRole("row", { name: /Taller/ })).toHaveTextContent(`Taller${TALLER.code}No calculable`);
  });

  test("UI-AGR-038: the header offers 'Cómo leer el reparto observado', which opens the help", async () => {
    renderPage();

    await userEvent.setup().click(screen.getByRole("button", { name: "Cómo leer el reparto observado" }));

    expect(await screen.findByRole("dialog", { name: "Cómo leer el reparto observado" })).toBeInTheDocument();
  });

  test("UI-AGR-038: the header link is the page's one way into the help", () => {
    renderPage();

    expect(screen.getAllByRole("button", { name: /reparto observado|significa|ayuda/i })).toHaveLength(1);
  });

  test("UI-AGR-038: on a phone, 'Cómo leer el reparto observado' stays in the header and opens the help", async () => {
    const width = window.innerWidth;
    Object.defineProperty(window, "innerWidth", { configurable: true, writable: true, value: 390 });
    // jsdom has no layout: answer the header's (max-width) query, and any (min-width) one, as a 390-px phone would.
    vi.stubGlobal("matchMedia", (query: string) => {
      const min = /min-width:\s*([\d.]+)px/.exec(query)?.[1];
      const max = /max-width:\s*([\d.]+)px/.exec(query)?.[1];
      return {
        matches: (min === undefined || Number(min) <= 390) && (max === undefined || 390 <= Number(max)),
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      } as MediaQueryList;
    });
    try {
      renderPage();
      const heading = screen.getByRole("heading", { level: 1 });
      const link = screen.getByRole("button", { name: "Cómo leer el reparto observado" });

      // In the compact header the link sits in the title block, after the heading.
      expect(heading.parentElement?.parentElement).toContainElement(link);
      await userEvent.setup().click(link);

      expect(await screen.findByRole("dialog", { name: "Cómo leer el reparto observado" })).toBeInTheDocument();
    } finally {
      vi.unstubAllGlobals();
      Object.defineProperty(window, "innerWidth", { configurable: true, writable: true, value: width });
    }
  });

  describe("UI-AGR-039: an impossible unattributed production share", () => {
    const WARNING =
      "Imposible: los puntos reciben más energía de la que produce la planta. Algún dato de Datadis es erróneo; revisa las anomalías con β observada muy alta.";

    function renderWithUnattributed(unallocated: number) {
      renderPage({
        observation: query.success<typeof getPlantSharingObservation>(
          observationFixture({
            sharingAgreements: [
              { ...REVISED, unallocatedShare: { ...REVISED.unallocatedShare!, unallocated, unregisteredShare: unallocated - 0.03 } },
              INITIAL,
              CURRENT,
            ],
          }),
        ),
      });
      return card("Reparto 2025");
    }

    test("UI-AGR-039: −47,48 % is the card's last finding, after the anomalies, in the warning tone, linking to the breakdown, with no value of its own", () => {
      const revised = renderWithUnattributed(-0.4748);

      const findings = within(revised).getByText("Qué revisar").nextElementSibling as HTMLElement;
      const items = within(findings).getAllByRole("listitem");
      const impossible = items[items.length - 1];
      expect(items[items.length - 2]).toHaveTextContent(/Ver anomalías$/);
      expect(impossible).toHaveTextContent(
        /^Reparto mayor que la producciónLos puntos reciben un 47,5 % más de lo que produce la planta\.Ver desglose$/,
      );
      expect(within(impossible).getByRole("link", { name: "Ver desglose" })).toHaveAttribute(
        "href",
        `/plants/${PLANT_ID}/sharing-agreements/observed/revised#produccion-no-atribuida`,
      );
      expect(within(revised).queryByText(/47,5 %$/)).not.toBeInTheDocument();
      expect(within(revised).queryByText(WARNING)).not.toBeInTheDocument();
    });

    test("UI-AGR-039: −0,05 % is rounding: no warning and no impossible finding", () => {
      const revised = renderWithUnattributed(-0.0005);

      expect(within(revised).queryByText(WARNING)).not.toBeInTheDocument();
      expect(within(revised).queryByText("Reparto mayor que la producción")).not.toBeInTheDocument();
    });

    test("UI-AGR-039: the finding counts no agreement as to review and leaves the all-clear notice as it is", async () => {
      // Nothing recommended and no anomaly, but an impossible share.
      renderPage({
        observation: query.success<typeof getPlantSharingObservation>(
          observationFixture({
            sharingAgreements: [
              { ...INITIAL, unallocatedShare: { days: 400, unallocated: -0.4748, registeredShareWithoutData: 0, unregisteredShare: -0.4748, supplies: [], ...APPLIED_WINDOW } },
            ],
            unattributedAnomalies: [],
          }),
        ),
      });

      expect(within(card("Reparto inicial 2023")).getByText("Reparto mayor que la producción")).toBeInTheDocument();
      expect(screen.getByRole("note")).toHaveTextContent("Todo aplicado, sin anomalías.");
      await userEvent.setup().click(screen.getByRole("button", { name: /más/i }));
      expect(screen.getByText("0 de 1")).toBeInTheDocument();
    });

    test("UI-AGR-039: 5,74 % has no warning and no impossible finding", () => {
      const revised = renderWithUnattributed(0.0574);

      expect(within(revised).queryByText(WARNING)).not.toBeInTheDocument();
      expect(within(revised).queryByText("Reparto mayor que la producción")).not.toBeInTheDocument();
    });
  });

  describe("the unattributed production on a card", () => {
    test("UI-AGR-039: the card shows neither its value, its explanation nor its parts", () => {
      renderPage();
      const revised = card("Reparto 2025");

      expect(within(revised).queryByText("6,7 %")).not.toBeInTheDocument();
      expect(within(revised).queryByText(/^Parte de la producción|corresponde a puntos que no tenían datos|^Resto:/)).not.toBeInTheDocument();
      expect(within(card("Reparto 2026")).queryByText("—")).not.toBeInTheDocument();
    });

    test("UI-AGR-040: the formula and the old name are nowhere on the page", () => {
      renderPage();

      expect(document.body.textContent).not.toMatch(/Σβ|sin explicar/i);
    });
  });

  test("UI-AGR-023: a card with a sent date says 'Fichero enviado el …', and one without says 'Fichero enviado: sin registrar'", () => {
    renderPage();

    expect(within(card("Reparto 2025")).getByText("Fichero enviado el 10/02/2025")).toBeInTheDocument();
    expect(within(card("Reparto 2026")).getByText("Fichero enviado: sin registrar")).toBeInTheDocument();
    expect(within(card("Reparto 2026")).queryByText("Sin registrar")).not.toBeInTheDocument();
  });

  test("UI-AGR-050: a card shows the legal activation date next to its sent date, and nothing more without one", () => {
    renderPage({
      observation: query.success<typeof getPlantSharingObservation>(
        observationFixture({
          sharingAgreements: [{ ...REVISED, distributorFileSentOn: "2024-11-12", legalActivationDate: "2025-01-01" }, INITIAL, CURRENT],
        }),
      ),
    });

    expect(within(card("Reparto 2025")).getByText("Fichero enviado el 12/11/2024 · Activación legal el 01/01/2025")).toBeInTheDocument();
    expect(within(card("Reparto 2026")).getByText("Fichero enviado: sin registrar")).toBeInTheDocument();
    expect(within(card("Reparto 2026")).queryByText(/Activación legal/)).not.toBeInTheDocument();
  });

  test("UI-AGR-023: a card counts its early and late applications under their labels", () => {
    renderPage({
      observation: query.success<typeof getPlantSharingObservation>(
        observationFixture({
          sharingAgreements: [
            { ...REVISED, anomalyCounts: buildSharingAnomalyCounts({ unknownCoefficient: 1, appliedEarly: 1, appliedLate: 2 }) },
            INITIAL,
            CURRENT,
          ],
        }),
      ),
    });

    const counts = within(card("Reparto 2025"))
      .getAllByRole("listitem")
      .map((item) => item.textContent);
    expect(counts).toEqual(expect.arrayContaining(["1 Coeficiente no registrado", "1 Aplicado antes de plazo", "2 Aplicado tarde"]));
    expect(counts.indexOf("1 Aplicado antes de plazo")).toBe(counts.indexOf("2 Aplicado tarde") - 1);
  });

  test("UI-AGR-024: an anomaly attributed to no agreement has no expected β, and says 'Sin acuerdo aplicado' in its place", () => {
    renderPage();
    const section = screen.getByRole("region", { name: "Anomalías sin acuerdo" });

    expect(within(section).getByRole("row", { name: /Recibe energía fuera del acuerdo/, hidden: true })).toHaveTextContent(
      /Sin acuerdo aplicado · β observada 2,0000 % · 30 días medibles$/,
    );
    expect(document.body.textContent).not.toMatch(/β esperada/);
  });

  describe("the 'Salen del reparto' line on a card", () => {
    /** Reparto 2025 with the given leaving rows' and 0 % rows' counts, as the summary returns them. */
    function renderWithLeaving(
      absent: Parameters<typeof buildObservationStatusCounts>[0],
      atZero: Parameters<typeof buildObservationStatusCounts>[0],
    ) {
      renderPage({
        observation: query.success<typeof getPlantSharingObservation>(
          observationFixture({
            sharingAgreements: [
              {
                ...REVISED,
                leavingStatusCounts: buildObservationStatusCounts(absent),
                leavesDistributionStatusCounts: buildObservationStatusCounts(atZero),
              },
              INITIAL,
              CURRENT,
            ],
          }),
        ),
      });
      return card("Reparto 2025");
    }

    test("UI-AGR-023: with absent supplies only, it counts them and those leaving on another date", () => {
      const revised = renderWithLeaving({ appliedSameDate: 1, appliedDifferentDate: 1 }, {});

      expect(within(revised).getByText(/^Salen del reparto/)).toHaveTextContent(/^Salen del reparto: 2 · 1 con fecha distinta$/);
    });

    test("UI-AGR-023: with supplies dropping to 0 % only, it counts them and those leaving on another date", () => {
      const revised = renderWithLeaving({}, { appliedDifferentDate: 4 });

      expect(within(revised).getByText(/^Salen del reparto/)).toHaveTextContent(/^Salen del reparto: 4 · 4 con fecha distinta$/);
    });

    test("UI-AGR-023: with both kinds, it adds their totals and their counts on another date", () => {
      const revised = renderWithLeaving({ appliedSameDate: 1, appliedDifferentDate: 1 }, { appliedSameDate: 2, notObserved: 1, appliedDifferentDate: 1 });

      expect(within(revised).getByText(/^Salen del reparto/)).toHaveTextContent(/^Salen del reparto: 6 · 2 con fecha distinta$/);
    });

    test("UI-AGR-023: with none leaving on another date, the line gives the total alone", () => {
      const revised = renderWithLeaving({ appliedSameDate: 1 }, { pendingApplication: 2 });

      expect(within(revised).getByText(/^Salen del reparto/)).toHaveTextContent(/^Salen del reparto: 3$/);
    });

    test("UI-AGR-023: with no supply leaving, the card has no 'Salen del reparto' line", () => {
      const revised = renderWithLeaving({}, {});

      expect(within(revised).queryByText(/Salen del reparto/)).not.toBeInTheDocument();
    });
  });

  describe("not applied coefficients and swapped supplies (#451)", () => {
    // Modelled on the real case: Casa Luna and Casa Sol receive each other's
    // coefficient; Casa Luna also has a stretch not applied with no swap, and
    // Casa Norte another kind of anomaly.
    const LUNA = supply("011", "Casa Luna");
    const SOL = supply("012", "Casa Sol");
    const notApplied = (id: string, of: typeof LUNA, swappedWith: typeof LUNA | null, observedBeta: number, days: number) =>
      buildSharingAnomaly({
        id,
        supply: of,
        type: SharingAnomalyResponseType.NOT_APPLIED,
        start: { from: "2025-03-01", to: "2025-03-01" },
        end: "2025-06-30",
        expectedBeta: of === LUNA ? 0.0315 : 0.0412,
        observedBeta,
        observedValidDays: days,
        swappedWith,
      });
    const SWAPPED = buildObservationSummary({
      ...REVISED,
      anomalies: [
        notApplied("na-luna-1", LUNA, SOL, 0.0412, 21),
        notApplied("na-luna-2", LUNA, SOL, 0.0411, 14),
        notApplied("na-luna-3", LUNA, null, 0.05, 9),
        notApplied("na-sol", SOL, LUNA, 0.0315, 35),
        REVISED.anomalies[0],
      ],
      anomalyCounts: buildSharingAnomalyCounts({ unknownCoefficient: 1, notApplied: 4 }),
      recommendations: [Recommendation.REVIEW_ANOMALIES],
    });

    function renderWithSwaps() {
      renderPage({
        observation: query.success<typeof getPlantSharingObservation>(
          observationFixture({ sharingAgreements: [SWAPPED, INITIAL], unattributedAnomalies: [] }),
        ),
      });
    }

    test("UI-AGR-043: the agreement's card counts its not applied coefficients, and 'Qué revisar' names them", () => {
      renderWithSwaps();
      const revised = card("Reparto 2025");

      expect(within(revised).getAllByRole("listitem").map((item) => item.textContent)).toEqual(
        expect.arrayContaining(["1 Coeficiente no registrado", "4 Coeficiente no aplicado"]),
      );
      expect(within(revised).getByText("Anomalías · 5")).toBeInTheDocument();
      const findings = within(within(revised).getByText("Qué revisar").nextElementSibling as HTMLElement).getAllByRole("listitem");
      expect(findings.map((item) => item.textContent)).toEqual([
        "5 anomalías1 coeficiente no registrado · 4 coeficientes no aplicadosVer anomalías",
        expect.stringMatching(/^Producción no atribuida/),
      ]);
    });

  });

  describe("the claim text (#436)", () => {
    const CLAIM_BUTTON = "Preparar texto de reclamación";
    const writeText = vi.fn();

    /**
     * jsdom exposes `navigator.clipboard` as a getter, and `userEvent.setup()`
     * installs a stub of its own: the override is defined, after setup.
     */
    const stubClipboard = (clipboard: unknown) =>
      Object.defineProperty(navigator, "clipboard", { value: clipboard, configurable: true, writable: true });

    async function openClaim() {
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: CLAIM_BUTTON }));
      await act(() => overlayHistorySettled());
      return { user, dialog: screen.getByRole("dialog", { name: "Texto de reclamación" }) };
    }

    const onlyAnomalies = (anomalies: ReturnType<typeof buildSharingAnomaly>[]) =>
      query.success<typeof getPlantSharingObservation>(
        observationFixture({ sharingAgreements: [{ ...CURRENT, anomalies }], unattributedAnomalies: [] }),
      );

    beforeEach(() => {
      writeText.mockReset().mockResolvedValue(undefined);
    });

    afterEach(async () => {
      // An overlay left open gives its history entry back on unmount.
      cleanup();
      await act(() => overlayHistorySettled());
      vi.unstubAllGlobals();
    });

    test("UI-AGR-046: 'Preparar texto de reclamación' is offered in 'Anomalías sin acuerdo' when one of them is claimable", () => {
      renderPage();

      expect(within(screen.getByRole("region", { name: "Anomalías sin acuerdo" })).getByRole("button", { name: CLAIM_BUTTON })).toBeInTheDocument();
      expect(screen.getAllByRole("button", { name: CLAIM_BUTTON })).toHaveLength(1);
    });

    test("UI-AGR-046: the button is not rendered without anomalies", () => {
      renderPage({ observation: onlyAnomalies([]) });

      expect(screen.queryByRole("heading", { name: /^Anomalías/ })).not.toBeInTheDocument();
      expect(screen.queryByRole("button", { name: CLAIM_BUTTON })).not.toBeInTheDocument();
    });

    test("UI-AGR-046: an agreement's only anomaly, APPLIED_EARLY, is claimed on the agreement's page, not here", () => {
      renderPage({
        observation: onlyAnomalies([
          buildSharingAnomaly({ supply: NORTE, type: SharingAnomalyResponseType.APPLIED_EARLY, expectedBeta: 0.03 }),
        ]),
      });

      expect(screen.queryByRole("heading", { name: /^Anomalías/ })).not.toBeInTheDocument();
      expect(screen.queryByRole("button", { name: CLAIM_BUTTON })).not.toBeInTheDocument();
    });

    test("UI-AGR-046: an agreement's only anomaly, APPLIED_LATE, is claimed on the agreement's page, not here", () => {
      renderPage({
        observation: onlyAnomalies([
          buildSharingAnomaly({ supply: NORTE, type: SharingAnomalyResponseType.APPLIED_LATE, expectedBeta: 0.03 }),
        ]),
      });

      expect(screen.queryByRole("heading", { name: /^Anomalías/ })).not.toBeInTheDocument();
      expect(screen.queryByRole("button", { name: CLAIM_BUTTON })).not.toBeInTheDocument();
    });

    test("UI-AGR-046: the button is not rendered when the analysis is not computable, whatever the anomalies", () => {
      renderPage({
        observation: query.success<typeof getPlantSharingObservation>(
          observationFixture({
            analysis: buildObservationAnalysis({
              computable: false,
              analysedFrom: null,
              analysedTo: null,
              notComputableReason: "PLANT_SUPPLY_WITHOUT_DATA",
            }),
          }),
        ),
      });

      expect(screen.getByRole("heading", { name: "No se puede calcular el reparto observado" })).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: CLAIM_BUTTON })).not.toBeInTheDocument();
    });

    test("UI-AGR-049: the dialog says Conluz sends nothing, and shows the claim in a read-only field", async () => {
      renderPage();
      const { dialog } = await openClaim();

      expect(within(dialog).getByRole("note")).toHaveTextContent(
        "Revisa el texto, completa los datos entre corchetes y quita lo que no quieras reclamar. Conluz no envía nada.",
      );
      const field = within(dialog).getByRole("textbox", { name: "Texto de reclamación" });
      expect(field).toHaveAttribute("readonly");
      expect((field as HTMLTextAreaElement).value).toMatch(/^Asunto: Revisión del reparto de autoconsumo colectivo/);
      expect((field as HTMLTextAreaElement).value).toContain(`1. CUPS ${ESTE.code}.`);
      expect(within(dialog).queryByRole("button", { name: /enviar/i })).not.toBeInTheDocument();
    });

    test("UI-AGR-049: 'Copiar texto' puts exactly the shown text on the clipboard and confirms it", async () => {
      renderPage();
      const { user, dialog } = await openClaim();
      stubClipboard({ writeText });

      await user.click(within(dialog).getByRole("button", { name: "Copiar texto" }));

      const shown = (within(dialog).getByRole("textbox", { name: "Texto de reclamación" }) as HTMLTextAreaElement).value;
      expect(writeText).toHaveBeenCalledExactlyOnceWith(shown);
      expect(within(dialog).getByRole("status")).toHaveTextContent("Texto copiado.");
      expect(within(dialog).getAllByRole("note").map((note) => note.textContent)).toContain("Texto copiado.");
    });

    test.each([
      ["no clipboard", () => undefined],
      ["a clipboard that refuses the write", () => ({ writeText: writeText.mockRejectedValue(new Error("denied")) })],
    ])("UI-AGR-049: with %s, a message says to copy the text by hand, and the text stays selectable", async (_, clipboard) => {
      renderPage();
      const { user, dialog } = await openClaim();
      stubClipboard(clipboard());

      await user.click(within(dialog).getByRole("button", { name: "Copiar texto" }));

      const message = "No se ha podido copiar. Selecciona el texto y cópialo a mano.";
      expect(within(dialog).getByRole("status")).toHaveTextContent(message);
      expect(within(dialog).getAllByRole("note").map((note) => note.textContent)).toContain(message);
      expect(within(dialog).queryByText("Texto copiado.")).not.toBeInTheDocument();
      expect(within(dialog).getByRole("textbox", { name: "Texto de reclamación" })).not.toBeDisabled();
    });

    test("UI-AGR-046, UI-AGR-049: opening the dialog and copying make no request", async () => {
      const fetchSpy = vi.spyOn(globalThis, "fetch");
      const xhrSpy = vi.spyOn(XMLHttpRequest.prototype, "open");
      try {
        renderPage();
        const { user, dialog } = await openClaim();
        stubClipboard({ writeText });
        await user.click(within(dialog).getByRole("button", { name: "Copiar texto" }));

        expect(customInstance).not.toHaveBeenCalled();
        expect(fetchSpy).not.toHaveBeenCalled();
        expect(xhrSpy).not.toHaveBeenCalled();
      } finally {
        fetchSpy.mockRestore();
        xhrSpy.mockRestore();
      }
    });

    test("UI-AGR-049: on a phone, the claim opens in the sheet, with the field and 'Copiar texto' in it", async () => {
      stubViewport(390);
      renderPage();
      const { dialog } = await openClaim();

      // The sheet is the overlay's phone variant; its class is the only trace of it in jsdom.
      expect(dialog).toHaveClass("MuiDrawer-paperAnchorBottom");
      expect(within(dialog).getByRole("textbox", { name: "Texto de reclamación" })).toBeInTheDocument();
      expect(within(dialog).getByRole("button", { name: "Copiar texto" })).toBeEnabled();
    });
  });
});

describe("the unattributed production, the data gaps and the early and late applications (#477)", () => {
  function renderWith(overrides: Partial<PlantSharingObservationResponse>) {
    renderPage({ observation: query.success<typeof getPlantSharingObservation>(observationFixture(overrides)) });
  }

  test("UI-AGR-039: at 1,6 % with 2,3 % without data the card lists the finding, linking to the agreement's breakdown; at 0,4 % and 0,6 % it does not", () => {
    // 2,3 points without data, less 0,7 points the supplies received more.
    const listed = buildUnallocatedShare({
      ...APPLIED_WINDOW,
      supplies: [
        buildUnallocatedSupply({ supply: OESTE, shareWithoutData: 0.023 }),
        buildUnallocatedSupply({ supply: SUR, deviation: 0.007 }),
      ],
    });
    // 0,6 points without data, less 0,2 points.
    const quiet = buildUnallocatedShare({
      ...APPLIED_WINDOW,
      supplies: [
        buildUnallocatedSupply({ supply: OESTE, shareWithoutData: 0.006 }),
        buildUnallocatedSupply({ supply: SUR, deviation: 0.002 }),
      ],
    });
    renderWith({
      sharingAgreements: [
        { ...REVISED, unallocatedShare: listed },
        { ...INITIAL, unallocatedShare: quiet },
      ],
    });
    const findings = within(card("Reparto 2025")).getByText("Qué revisar").nextElementSibling as HTMLElement;
    const finding = within(findings).getAllByRole("listitem").at(-1)!;

    expect(finding).toHaveTextContent(
      "Producción no atribuida1,6 % de la producción no llegó a ningún punto con datos: 2,3 pp por puntos sin datos y −0,7 pp de lo que faltó o sobró a los puntos con datos.Ver desglose",
    );
    expect(within(finding).getByRole("link", { name: "Ver desglose" })).toHaveAttribute(
      "href",
      `/plants/${PLANT_ID}/sharing-agreements/observed/revised#produccion-no-atribuida`,
    );
    expect(within(card("Reparto inicial 2023")).queryByText("Qué revisar")).not.toBeInTheDocument();
    expect(within(card("Reparto inicial 2023")).queryByText("Producción no atribuida")).not.toBeInTheDocument();
  });

  test("UI-AGR-052: the plant's page lists no data gaps, which are on each agreement's page", () => {
    renderWith({
      analysis: buildObservationAnalysis({
        analysedFrom: "2023-04-01",
        analysedTo: "2026-10-31",
        dataGaps: [
          buildSupplyDataGap({ supply: OESTE, incompleteDays: 1309, missingHours: 31416 }),
          buildSupplyDataGap({ supply: NORTE, incompleteDays: 4, missingHours: 9 }),
        ],
        plantDataGaps: { incompleteDays: 1, missingHours: 1 },
      }),
    });

    expect(screen.queryByRole("region", { name: "Días incompletos" })).not.toBeInTheDocument();
    expect(screen.queryByText(/días incompletos/)).not.toBeInTheDocument();
  });
});

describe("agreement summaries and the anomalies attributed to no agreement (#486)", () => {
  const CLAIM_BUTTON = "Preparar texto de reclamación";
  // Two anomalies attributed to "Reparto 2025" (Casa Norte, Casa Sur) and two to none.
  const UNATTRIBUTED = [
    buildSharingAnomaly({
      id: "u-oeste",
      supply: OESTE,
      type: SharingAnomalyResponseType.UNKNOWN_COEFFICIENT,
      start: { from: "2022-06-01", to: "2022-06-01" },
      end: "2022-08-31",
      observedBeta: 0.011,
      observedValidDays: 40,
    }),
    buildSharingAnomaly({
      id: "u-este",
      supply: ESTE,
      type: SharingAnomalyResponseType.ENERGY_OUTSIDE_AGREEMENT,
      start: { from: "2022-01-01", to: "2022-01-01" },
      end: "2022-03-31",
      observedBeta: 0.02,
      observedValidDays: 30,
    }),
  ];
  const withUnattributed = (unattributedAnomalies = UNATTRIBUTED) =>
    query.success<typeof getPlantSharingObservation>(observationFixture({ unattributedAnomalies }));
  const header = () => screen.getByTestId("detail-header");
  const section = () => screen.getByRole("region", { name: "Anomalías sin acuerdo" });

  afterEach(async () => {
    // An overlay left open gives its history entry back on unmount.
    cleanup();
    await act(() => overlayHistorySettled());
  });

  test("UI-AGR-023: the page lists no attributed anomaly and no 'Días incompletos'; each card keeps its counts, findings and links", () => {
    renderPage({ observation: withUnattributed() });

    // Casa Norte's and Casa Sur's anomalies are attributed to "Reparto 2025": its card counts them, its page lists them.
    expect(screen.queryByRole("region", { name: /^Casa (Norte|Sur)/, hidden: true })).not.toBeInTheDocument();
    expect(screen.queryByRole("row", { name: /Coeficiente no registrado.*2025|Vuelve a un coeficiente anterior/, hidden: true })).not.toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Días incompletos" })).not.toBeInTheDocument();
    const revised = card("Reparto 2025");
    expect(within(revised).getAllByRole("listitem").map((item) => item.textContent)).toEqual(
      expect.arrayContaining(["1 Coeficiente no registrado", "1 Vuelve a un coeficiente anterior"]),
    );
    expect(within(revised).getByText("Anomalías · 2")).toBeInTheDocument();
    expect(within(revised).getByText("Qué revisar")).toBeInTheDocument();
    expect(within(revised).getByRole("link", { name: "Ver anomalías" })).toHaveAttribute(
      "href",
      `/plants/${PLANT_ID}/sharing-agreements/observed/revised#anomalias`,
    );
  });

  test("UI-AGR-023: 'Anomalías sin acuerdo' follows the agreement cards and lists only the anomalies attributed to none", () => {
    renderPage({ observation: withUnattributed() });

    const headings = screen.getAllByRole("heading", { level: 2 }).map((heading) => heading.textContent);
    expect(headings.indexOf("Anomalías sin acuerdo")).toBe(headings.indexOf("Acuerdos") + 1);
    expect(within(section()).getAllByRole("heading", { level: 3 }).map((heading) => heading.textContent)).toEqual([
      expect.stringContaining("Casa Oeste"),
      expect.stringContaining("Casa Este"),
    ]);
  });

  test("UI-AGR-038: the InfoHint next to 'Anomalías sin acuerdo' says how an anomaly is attributed", async () => {
    const user = userEvent.setup();
    renderPage({ observation: withUnattributed() });

    await user.click(within(section()).getByRole("button", { name: "Qué es Anomalías sin acuerdo" }));

    expect(within(section()).getByRole("status")).toHaveTextContent(
      /^Conluz asigna cada anomalía al acuerdo que Datadis muestra aplicado para ese punto cuando la anomalía empieza\. Si empieza antes de que se observe ningún acuerdo aplicado para el punto \(por ejemplo, con datos anteriores al primer acuerdo, o con datos erróneos\), no hay acuerdo al que asignarla y no tiene β esperada\.$/,
    );
  });

  test("UI-AGR-024: each anomaly attributed to none says 'Sin acuerdo aplicado' where an expected β would be", () => {
    renderPage({ observation: withUnattributed() });

    for (const name of [/Coeficiente no registrado/, /Recibe energía fuera del acuerdo/]) {
      expect(within(section()).getByRole("row", { name, hidden: true })).toHaveTextContent(/Sin acuerdo aplicado · β observada/);
    }
    expect(section().textContent).not.toMatch(/β esperada/);
  });

  test("UI-AGR-046, UI-AGR-047: the section's claim lists the anomalies attributed to none, in the page's order, and never an attributed one", async () => {
    const user = userEvent.setup();
    renderPage({ observation: withUnattributed() });

    expect(screen.getAllByRole("button", { name: CLAIM_BUTTON })).toHaveLength(1);
    await user.click(within(section()).getByRole("button", { name: CLAIM_BUTTON }));
    await act(() => overlayHistorySettled());
    const dialog = screen.getByRole("dialog", { name: "Texto de reclamación" });
    const text = (within(dialog).getByRole("textbox", { name: "Texto de reclamación" }) as HTMLTextAreaElement).value;

    expect(text).toContain(`1. CUPS ${OESTE.code}.`);
    expect(text).toContain(`2. CUPS ${ESTE.code}.`);
    expect(text).not.toMatch(/^3\. /m);
    expect(text).not.toContain(NORTE.code);
    expect(text).not.toContain(SUR.code);
  });

  test("UI-AGR-023, UI-AGR-046: with attributed anomalies only, neither the section nor any claim button appears", () => {
    renderPage({ observation: withUnattributed([]) });

    expect(card("Reparto 2025")).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: /^Anomalías/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: CLAIM_BUTTON })).not.toBeInTheDocument();
  });

  test("UI-AGR-023: the header counts only the anomalies attributed to none: 1 among several attributed ones", async () => {
    const user = userEvent.setup();
    renderPage({ observation: withUnattributed([UNATTRIBUTED[1]]) });

    expect(within(header()).getByText("Anomalías sin acuerdo").nextElementSibling).toHaveTextContent(/^1$/);
    expect(within(header()).queryByText(/^Anomalías$/)).not.toBeInTheDocument();
    await user.click(within(header()).getByRole("button", { name: "Qué es Anomalías sin acuerdo" }));
    // The header has live regions of its own: the hint's is the one that now holds text.
    expect(within(header()).getAllByRole("status").map((region) => region.textContent)).toContain(
      "Las anomalías de cada acuerdo se cuentan en su tarjeta y se listan en la página del acuerdo; aquí solo se cuentan las que no se asignan a ninguno.",
    );
  });

  test("UI-AGR-023: with no anomaly attributed to none, the header has no anomaly count", () => {
    renderPage({ observation: withUnattributed([]) });

    expect(within(header()).getByText("Puntos con datos")).toBeInTheDocument();
    expect(within(header()).queryByText(/^Anomalías/)).not.toBeInTheDocument();
  });

  test("UI-AGR-039: a card lists its findings in the order of the agreement page's sections, the impossible value last", () => {
    renderPage({
      observation: query.success<typeof getPlantSharingObservation>(
        observationFixture({
          sharingAgreements: [
            {
              ...REVISED,
              // The backend returns the anomalies before the dates.
              recommendations: [Recommendation.REVIEW_ANOMALIES, Recommendation.SET_DATES],
              unallocatedShare: { ...REVISED.unallocatedShare!, unallocated: -0.4748, unregisteredShare: -0.5048 },
            },
          ],
        }),
      ),
    });
    const findings = within(within(card("Reparto 2025")).getByText("Qué revisar").nextElementSibling as HTMLElement).getAllByRole(
      "listitem",
    );

    expect(findings.map((item) => within(item).getByRole("link").textContent)).toEqual([
      "Fijar fechas",
      "Ver anomalías",
      "Ver desglose",
    ]);
    expect(findings[2]).toHaveTextContent(/^Reparto mayor que la producción/);
  });
});
