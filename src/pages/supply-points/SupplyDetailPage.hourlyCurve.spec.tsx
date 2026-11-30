import "@testing-library/jest-dom";
import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from "vitest";
import { act, cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { focusManager } from "@tanstack/react-query";
import { renderWithProviders } from "../../test/renderWithProviders";
import { query } from "../../test/queryState";
import { apiError } from "../../test/apiError";
import { pressBack, stubViewport } from "../../test/overlay";
import { overlayHistorySettled } from "../../components/ResponsiveOverlay/overlayHistory";
import {
  buildCommunity,
  buildCommunityCapabilities,
  buildMemberRecord,
  buildSupply,
  buildSupplyCapabilities,
  buildSupplyDatadisConsumptionMonth,
} from "../../test/fixtures";
import { routeRequests, type RequestRouter } from "../../test/requestRouter";
import type { SupplyCapabilitiesResponse, SupplyDatadisConsumptionMonthResponse, SupplyResponse } from "../../api/models";

// Tier 2 for the months listing only: its subject is how often it is read
// (once per opening, UI-SUP-031), so the real generated hook runs against a
// routed customInstance. Every other read is mocked in tier 1 below.
const { mockCustomInstance } = vi.hoisted(() => ({ mockCustomInstance: vi.fn() }));
vi.mock(import("../../http/custom-instance"), async (importOriginal) => ({
  ...(await importOriginal()),
  customInstance: <T,>(config: Parameters<(typeof import("../../http/custom-instance"))["customInstance"]>[0]) =>
    mockCustomInstance(config) as Promise<T>,
}));

vi.mock(import("./useSupplyInActiveCommunity"), () => ({ useSupplyInActiveCommunity: vi.fn() }));
vi.mock(import("../production/usePlantInActiveCommunity"), () => ({ usePlantInActiveCommunity: vi.fn() }));
vi.mock(import("../../api/supplies/supplies"), async (importOriginal) => ({
  ...(await importOriginal()),
  useGetSupplyEnergyMetrics: vi.fn(),
  useGetPartitionCoefficientHistory: vi.fn(),
}));
vi.mock(import("../../api/communities/communities"), async (importOriginal) => ({
  ...(await importOriginal()),
  useGetCommunityById: vi.fn(),
}));
// jsdom cannot save a file: what would be saved is observed here.
vi.mock(import("../../utils/triggerBrowserDownload"), () => ({ triggerBrowserDownload: vi.fn() }));

import { useSupplyInActiveCommunity } from "./useSupplyInActiveCommunity";
import { usePlantInActiveCommunity } from "../production/usePlantInActiveCommunity";
import {
  getSupplyEnergyMetrics,
  useGetPartitionCoefficientHistory,
  useGetSupplyEnergyMetrics,
  type getPartitionCoefficientHistory,
} from "../../api/supplies/supplies";
import { getCommunityById, useGetCommunityById } from "../../api/communities/communities";
import { AXIOS_INSTANCE } from "../../http/custom-instance";
import { triggerBrowserDownload } from "../../utils/triggerBrowserDownload";
import { SupplyDetailPage } from "./SupplyDetailPage";
import { AUGUST_2026, NOTHING_PUBLISHED, derivedSupplyFigures } from "../historical-analysis/historicalAnalysis.testData";

const SUPPLY_ID = "supply-1";
const CUPS = "ES0021000000000000AA";
const COMMUNITY_ID = "community-a";
const CSV_URL = `/api/v1/supplies/${SUPPLY_ID}/consumption/datadis/hourly/csv`;
const MONTHS_URL = `/api/v1/supplies/${SUPPLY_ID}/consumption/datadis/hourly/months`;

const SUMMARY = "En este punto";
const SECTION = "Curva horaria";
const OPEN = "Descargar curva horaria";
const FILE_LINE = "Un fichero CSV con los datos horarios de Datadis de este punto, listo para abrir en una hoja de cálculo.";

/**
 * Four listed months, newest first, with a gap: two partial, two complete.
 * August 2026 is the latest published month of AUGUST_2026.
 */
const LISTED: SupplyDatadisConsumptionMonthResponse[] = [
  buildSupplyDatadisConsumptionMonth({ month: "2026-11", hoursWithData: 312, expectedHours: 720 }),
  buildSupplyDatadisConsumptionMonth({ month: "2026-08", hoursWithData: 744, expectedHours: 744 }),
  buildSupplyDatadisConsumptionMonth({ month: "2026-07", hoursWithData: 744, expectedHours: 744 }),
  buildSupplyDatadisConsumptionMonth({ month: "2025-12", hoursWithData: 700, expectedHours: 744 }),
];
const LISTED_LABELS = [
  "Noviembre de 2026 · 312 de 720 horas",
  "Agosto de 2026 · completo",
  "Julio de 2026 · completo",
  "Diciembre de 2025 · 700 de 744 horas",
];

/** The owner's view: the supply reports canRead to its owner (lucoenergia/conluz#636). */
const OWNER: Partial<SupplyCapabilitiesResponse> = { canRead: true };
/** A community admin's view of another member's supply. */
const ADMIN: Partial<SupplyCapabilitiesResponse> = { canRead: true, canEdit: true, canDelete: true, canTransferOwnership: true };
/** The same admin, as a supply of a backend with lucoenergia/conluz#643 reports it. */
const UPLOADER: Partial<SupplyCapabilitiesResponse> = { ...ADMIN, canImportHourlyCurve: true };
const UPLOAD = "Subir curva horaria";
const DOWNLOAD_ROW = "Descarga en CSV los datos horarios de Datadis de un mes";
const DOWNLOAD_OR_UPLOAD_ROW = "Descarga o sube los datos horarios del punto";

function supplyWith(capabilities: Partial<SupplyCapabilitiesResponse> = OWNER, overrides: Partial<SupplyResponse> = {}) {
  return buildSupply({
    id: SUPPLY_ID,
    name: "Casa de Lucía",
    code: CUPS,
    enabled: true,
    plant: null,
    community: { id: COMMUNITY_ID, name: "Sol Común" },
    user: { id: "owner-1" },
    ownerRecord: buildMemberRecord({ fullName: "Lucía Martínez Soler" }),
    capabilities: buildSupplyCapabilities(capabilities),
    ...overrides,
  });
}

type Metrics = ReturnType<typeof useGetSupplyEnergyMetrics>;
type SupplyRead = ReturnType<typeof useSupplyInActiveCommunity>;

const published = (period: { startDate: string | null; endDate: string | null }) =>
  query.success<typeof getSupplyEnergyMetrics>(derivedSupplyFigures(supplyWith(), { period }));

function render(supply: SupplyResponse | SupplyRead, metrics: Metrics = published(AUGUST_2026)) {
  const read: SupplyRead =
    "supply" in supply ? supply : { supply, isLoading: false, isNotFound: false, error: null, refetch: vi.fn() };
  vi.mocked(useSupplyInActiveCommunity).mockReturnValue(read);
  vi.mocked(usePlantInActiveCommunity).mockReturnValue({
    plant: undefined,
    isLoading: false,
    isNotFound: false,
    error: null,
    refetch: vi.fn(),
  });
  vi.mocked(useGetSupplyEnergyMetrics).mockImplementation((_id, _params, options) =>
    options?.query?.enabled === false ? query.disabled() : metrics,
  );
  vi.mocked(useGetPartitionCoefficientHistory).mockReturnValue(query.success<typeof getPartitionCoefficientHistory>([]));
  vi.mocked(useGetCommunityById).mockReturnValue(
    query.success<typeof getCommunityById>(
      buildCommunity({ id: COMMUNITY_ID, capabilities: buildCommunityCapabilities({ canRead: true }) }),
    ),
  );
  return renderWithProviders(<SupplyDetailPage />, { route: `/supply-points/${SUPPLY_ID}`, activeCommunityId: COMMUNITY_ID });
}

const summary = () => screen.queryByRole("region", { name: SUMMARY });
const curveSection = () => screen.queryByRole("region", { name: SECTION });
const dialog = () => screen.getByRole("dialog", { name: OPEN });
const monthField = () => within(dialog()).getByRole("combobox", { name: "Mes" });
const downloadButton = () => within(dialog()).getByRole("button", { name: /^(Descargar|Descargando…)$/ });

async function openDialog(user: ReturnType<typeof userEvent.setup>) {
  await user.click(within(curveSection()!).getByRole("button", { name: OPEN }));
  const opened = await screen.findByRole("dialog", { name: OPEN });
  await act(() => overlayHistorySettled());
  return opened;
}

async function chooseMonth(user: ReturnType<typeof userEvent.setup>, label: string) {
  await user.click(monthField());
  await user.click(await screen.findByRole("option", { name: label }));
}

/** Opens the overlay and waits for the listing and the preselection to settle. */
async function openReady(user: ReturnType<typeof userEvent.setup>) {
  const opened = await openDialog(user);
  await waitFor(() => expect(downloadButton()).toBeEnabled());
  return opened;
}

const csv = new Blob(["cups;date;time\r\n"], { type: "text/csv" });
let axiosGet: Mock;
let scrollIntoView: Mock;
let router: RequestRouter;
/** What the months listing answers; a spec replaces it before opening the overlay. */
let answerMonths: () => unknown;

const monthsRequests = () => router.requests.filter((request) => request.url === MONTHS_URL).length;

/** Answers the CSV request with the file, named by the server unless `headers` says otherwise. */
function serveFile(headers: Record<string, string> = { "content-disposition": `attachment; filename="${CUPS}-2026-08.csv"` }) {
  axiosGet.mockResolvedValue({ data: csv, headers });
}

/** A refusal as axios hands it to a blob request: the RestError body still inside a Blob. */
function blobError(status: number, code?: string) {
  const error = apiError(status, code ? { code: code as never } : undefined);
  error.response.data = new Blob([JSON.stringify(error.response.data)], { type: "application/json" });
  return error;
}

beforeEach(() => {
  vi.clearAllMocks();
  answerMonths = () => LISTED;
  router = routeRequests([{ method: "GET", url: MONTHS_URL, respond: () => answerMonths() }]);
  mockCustomInstance.mockImplementation(router.handle);
  axiosGet = vi.spyOn(AXIOS_INSTANCE, "get") as unknown as Mock;
  // jsdom implements no scrolling; the jump is observed through this spy.
  scrollIntoView = vi.fn();
  Element.prototype.scrollIntoView = scrollIntoView as unknown as Element["scrollIntoView"];
});

afterEach(async () => {
  // An overlay left open gives its history entry back on unmount.
  cleanup();
  await act(() => overlayHistorySettled());
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("UI-SUP-029 the \"En este punto\" summary leads to each section (#457)", () => {
  it("UI-SUP-029 an owner sees three rows, in page order, in the region named \"En este punto\", under the header", () => {
    render(supplyWith());

    const region = summary()!;
    expect(within(region).getAllByRole("button").map((row) => row.getAttribute("aria-label"))).toEqual([
      "Histórico de coeficientes",
      "Último mes publicado",
      "Curva horaria",
    ]);
    expect(region).toHaveTextContent("Descarga en CSV los datos horarios de Datadis de un mes");
    // No visible title: the region is named for assistive technology only.
    expect(within(region).queryByRole("heading")).not.toBeInTheDocument();
    // Directly under the header, before every section it leads to.
    const header = screen.getByRole("heading", { level: 1, name: "Casa de Lucía" });
    expect(header.compareDocumentPosition(region) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    for (const name of ["Histórico de coeficientes", "Último mes publicado", SECTION]) {
      const section = screen.getByRole("region", { name });
      expect(region.compareDocumentPosition(section) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    }
  });

  it("UI-SUP-029 the rows carry no status", () => {
    render(supplyWith());

    for (const row of within(summary()!).getAllByRole("button")) {
      expect(row.getAttribute("aria-label")).not.toContain(":");
    }
  });

  it.each([
    ["Histórico de coeficientes", "supply-coefficient-history"],
    ["Último mes publicado", "supply-latest-month"],
    ["Curva horaria", "supply-hourly-curve"],
  ])("UI-SUP-029 the %s row scrolls to its section and focuses its heading", async (label, sectionId) => {
    const user = userEvent.setup();
    render(supplyWith());

    await user.click(within(summary()!).getByRole("button", { name: label }));

    expect(scrollIntoView).toHaveBeenCalledTimes(1);
    expect(scrollIntoView.mock.contexts[0]).toHaveAttribute("id", sectionId);
    const section = document.getElementById(sectionId)!;
    expect(section).toHaveAccessibleName(label);
    expect(within(section).getByRole("heading", { name: label })).toHaveFocus();
  });

  it("UI-SUP-029 AC2 with canImportHourlyCurve, the \"Curva horaria\" row reads that the data can be downloaded or uploaded", () => {
    render(supplyWith(UPLOADER, { user: { id: "another-member" } }));

    const row = within(summary()!).getByRole("button", { name: "Curva horaria" });
    expect(row).toHaveTextContent(DOWNLOAD_OR_UPLOAD_ROW);
    expect(summary()).not.toHaveTextContent(DOWNLOAD_ROW);
  });

  it.each([
    ["its owner", OWNER],
    ["an admin without canImportHourlyCurve", ADMIN],
  ])("UI-SUP-029 AC2 for %s, the \"Curva horaria\" row keeps the download text", (_who, capabilities) => {
    render(supplyWith(capabilities));

    const row = within(summary()!).getByRole("button", { name: "Curva horaria" });
    expect(row).toHaveTextContent(DOWNLOAD_ROW);
    expect(summary()).not.toHaveTextContent(DOWNLOAD_OR_UPLOAD_ROW);
  });

  it("UI-SUP-029 with canRead not allowed, no row and no summary render", () => {
    render(supplyWith({ canRead: false }));

    // The page itself still renders, with the latest month's heading only.
    expect(screen.getByRole("heading", { level: 1, name: "Casa de Lucía" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Último mes publicado" })).toBeInTheDocument();
    expect(summary()).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Histórico de coeficientes" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Curva horaria" })).not.toBeInTheDocument();
  });

  it("UI-SUP-029 while the supply is still loading, no summary renders", () => {
    render({ supply: undefined, isLoading: true, isNotFound: false, error: null, refetch: vi.fn() });

    expect(summary()).not.toBeInTheDocument();
  });

  it("UI-SUP-029 when the supply failed to load, no summary renders", () => {
    render({ supply: undefined, isLoading: false, isNotFound: false, error: apiError(500), refetch: vi.fn() });

    expect(summary()).not.toBeInTheDocument();
  });
});

describe("UI-SUP-030 the \"Curva horaria\" section follows the supply's canRead (#457)", () => {
  it("UI-SUP-030 the owner sees \"Curva horaria\" last on the page, with its button", () => {
    render(supplyWith());

    const section = curveSection()!;
    expect(within(section).getByRole("heading", { name: SECTION })).toBeInTheDocument();
    expect(section).toHaveTextContent(
      "Descarga los datos horarios de Datadis de este punto, mes a mes, para analizarlos en una hoja de cálculo.",
    );
    expect(within(section).getByRole("button", { name: OPEN })).toBeEnabled();
    const regions = screen.getAllByRole("region").filter((region) => region !== summary());
    expect(regions.at(-1)).toBe(section);
    // After the latest month, which came last before it.
    const latestMonth = screen.getByRole("region", { name: "Último mes publicado" });
    expect(latestMonth.compareDocumentPosition(section) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("UI-SUP-030 AC2 rendering the page does not request the months listing; pressing the button requests it once", async () => {
    const user = userEvent.setup();
    render(supplyWith());

    expect(curveSection()).toBeInTheDocument();
    expect(monthsRequests()).toBe(0);

    await openReady(user);

    expect(monthsRequests()).toBe(1);
  });

  it("UI-SUP-030 a supply whose canRead is not allowed renders neither the section nor its row", () => {
    render(supplyWith({ canRead: false }));

    expect(curveSection()).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: OPEN })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Curva horaria" })).not.toBeInTheDocument();
  });

  it("UI-SUP-030 AC8 a community admin viewing another member's supply sees the section and downloads with it", async () => {
    const user = userEvent.setup();
    serveFile();
    render(supplyWith(ADMIN, { user: { id: "another-member" } }));

    await openReady(user);
    await user.click(downloadButton());

    await waitFor(() => expect(triggerBrowserDownload).toHaveBeenCalledWith(csv, `${CUPS}-2026-08.csv`));
    expect(axiosGet).toHaveBeenCalledWith(CSV_URL, { responseType: "blob", params: { month: "2026-08" } });
  });

  it("UI-SUP-030 AC1 with canImportHourlyCurve, \"Subir curva horaria\" follows \"Descargar curva horaria\" in the section", () => {
    render(supplyWith(UPLOADER, { user: { id: "another-member" } }));

    const buttons = within(curveSection()!).getAllByRole("button");
    expect(buttons.map((button) => button.textContent)).toEqual([OPEN, UPLOAD]);
    expect(buttons[1]).toBeEnabled();
  });

  it.each([
    ["its owner", OWNER],
    ["an admin without canImportHourlyCurve", ADMIN],
  ])("UI-SUP-030 AC1 for %s, no upload renders and the download is unchanged", (_who, capabilities) => {
    render(supplyWith(capabilities));

    expect(screen.queryByRole("button", { name: UPLOAD })).not.toBeInTheDocument();
    expect(within(curveSection()!).getAllByRole("button").map((button) => button.textContent)).toEqual([OPEN]);
  });

  it("UI-SUP-030 AC1 another member, to whom the supply reports nothing, sees neither button", () => {
    render(supplyWith({}, { user: { id: "another-member" } }));

    expect(screen.queryByRole("button", { name: UPLOAD })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: OPEN })).not.toBeInTheDocument();
  });

  it("UI-SUP-030 AC8 a disabled supply still shows the section", () => {
    render(supplyWith(OWNER, { enabled: false }));

    expect(within(curveSection()!).getByRole("button", { name: OPEN })).toBeEnabled();
    expect(within(summary()!).getByRole("button", { name: "Curva horaria" })).toBeInTheDocument();
  });
});

describe("UI-SUP-031 the overlay offers exactly the listed months and downloads the one selected (#457)", () => {
  it("UI-SUP-031 AC3 states the count and range, lists the months newest first with their completeness, and preselects the latest published month", async () => {
    const user = userEvent.setup();
    // Out of order on purpose: the overlay lists them newest first whatever order they come in.
    answerMonths = () => [LISTED[2], LISTED[0], LISTED[3], LISTED[1]];
    render(supplyWith(), published(AUGUST_2026));

    await openReady(user);

    // Four listed months, not the 12 months between the oldest and the newest.
    expect(within(dialog()).getByText("Hay datos de 4 meses, de diciembre de 2025 a noviembre de 2026.")).toBeVisible();
    expect(within(dialog()).getByText(FILE_LINE)).toBeVisible();
    expect(monthField()).toHaveTextContent("Agosto de 2026 · completo");
    await user.click(monthField());
    const options = within(await screen.findByRole("listbox")).getAllByRole("option");
    expect(options.map((option) => option.textContent)).toEqual(LISTED_LABELS);
    expect(screen.getByRole("option", { name: "Agosto de 2026 · completo" })).toHaveAttribute("aria-selected", "true");
  });

  it("UI-SUP-031 AC3 the statements are plain text, not an alert or a note", async () => {
    const user = userEvent.setup();
    render(supplyWith());

    await openReady(user);

    expect(within(dialog()).queryByRole("alert")).not.toBeInTheDocument();
    expect(within(dialog()).queryByRole("note")).not.toBeInTheDocument();
  });

  it("UI-SUP-031 AC3 with one listed month, the sentence is singular", async () => {
    const user = userEvent.setup();
    answerMonths = () => [buildSupplyDatadisConsumptionMonth({ month: "2026-11", hoursWithData: 720, expectedHours: 720 })];
    render(supplyWith());

    await openReady(user);

    expect(within(dialog()).getByText("Hay datos de 1 mes: noviembre de 2026.")).toBeVisible();
    expect(monthField()).toHaveTextContent("Noviembre de 2026 · completo");
  });

  it("UI-SUP-031 AC3 a latest published month that is not listed preselects the newest listed month", async () => {
    const user = userEvent.setup();
    render(supplyWith(), published({ startDate: "2026-09-01T00:00:00+02:00", endDate: "2026-10-01T00:00:00+02:00" }));

    await openReady(user);

    expect(monthField()).toHaveTextContent("Noviembre de 2026 · 312 de 720 horas");
  });

  it("UI-SUP-031 AC3 with nothing published, the newest listed month is preselected", async () => {
    const user = userEvent.setup();
    render(supplyWith(), published(NOTHING_PUBLISHED));

    await openReady(user);

    expect(monthField()).toHaveTextContent("Noviembre de 2026 · 312 de 720 horas");
  });

  it("UI-SUP-031 when the latest published month failed to load, the newest listed month is preselected", async () => {
    const user = userEvent.setup();
    render(supplyWith(), query.error(apiError(500)));

    await openReady(user);

    expect(monthField()).toHaveTextContent("Noviembre de 2026 · 312 de 720 horas");
  });

  it("UI-SUP-031 AC4 with no listed month, it says there is no data and offers no download", async () => {
    const user = userEvent.setup();
    answerMonths = () => [];
    render(supplyWith());

    await openDialog(user);

    expect(await within(dialog()).findByText("Todavía no hay datos de Datadis para este punto.")).toBeVisible();
    expect(within(dialog()).queryByRole("combobox", { name: "Mes" })).not.toBeInTheDocument();
    expect(within(dialog()).queryByRole("button", { name: "Descargar" })).not.toBeInTheDocument();
    // "Cerrar" is the one way out, so the close icon of the same name is not shown (UI-OVL-010).
    expect(within(dialog()).getAllByRole("button", { name: "Cerrar" })).toHaveLength(1);
  });

  it("UI-SUP-031 AC4 while the listing loads, the field shows no month and the download is disabled", async () => {
    const user = userEvent.setup();
    answerMonths = () => new Promise(() => {});
    render(supplyWith());

    await openDialog(user);

    expect(monthField()).toHaveAttribute("aria-disabled", "true");
    expect(monthField()).not.toHaveTextContent(/de 20\d\d/);
    expect(downloadButton()).toBeDisabled();
  });

  it("UI-SUP-031 AC4 while the latest published month loads, the download stays disabled", async () => {
    const user = userEvent.setup();
    render(supplyWith(), query.loading());

    await openDialog(user);
    await waitFor(() => expect(monthsRequests()).toBe(1));
    await within(dialog()).findByText("Hay datos de 4 meses, de diciembre de 2025 a noviembre de 2026.");

    expect(monthField()).toHaveAttribute("aria-disabled", "true");
    expect(downloadButton()).toBeDisabled();
  });

  it("UI-SUP-031 AC4 a listing error shows the load error with a retry that reads it again, and no download", async () => {
    const user = userEvent.setup();
    answerMonths = () => Promise.reject(apiError(500));
    render(supplyWith());

    await openDialog(user);

    const failed = await within(dialog()).findByRole("alert");
    expect(failed).toHaveTextContent("No se pudieron cargar los meses con datos de este punto.");
    expect(within(dialog()).queryByRole("combobox", { name: "Mes" })).not.toBeInTheDocument();
    expect(within(dialog()).queryByRole("button", { name: "Descargar" })).not.toBeInTheDocument();

    answerMonths = () => LISTED;
    await user.click(within(failed).getByRole("button", { name: "Reintentar" }));

    await waitFor(() => expect(downloadButton()).toBeEnabled());
    expect(monthsRequests()).toBe(2);
  });

  it("UI-SUP-031 changing the month and retrying a failed download read the listing no second time", async () => {
    const user = userEvent.setup();
    axiosGet.mockRejectedValue(blobError(500));
    render(supplyWith());

    await openReady(user);
    await chooseMonth(user, "Julio de 2026 · completo");
    await user.click(downloadButton());
    await within(dialog()).findByRole("alert");
    await user.click(downloadButton());
    await waitFor(() => expect(axiosGet).toHaveBeenCalledTimes(2));
    await within(dialog()).findByRole("alert");
    // Coming back to the window does not read it again either.
    act(() => {
      focusManager.setFocused(false);
      focusManager.setFocused(true);
    });
    focusManager.setFocused(undefined);
    await act(() => Promise.resolve());

    expect(monthsRequests()).toBe(1);
  });

  it("UI-SUP-031 closing and reopening the overlay reads the listing again", async () => {
    const user = userEvent.setup();
    render(supplyWith());

    await openReady(user);
    await user.click(within(dialog()).getByRole("button", { name: "Cancelar" }));
    await waitFor(() => expect(screen.queryByRole("dialog", { hidden: true })).not.toBeInTheDocument());
    await act(() => overlayHistorySettled());
    await openReady(user);

    expect(monthsRequests()).toBe(2);
  });

  it("UI-SUP-031 AC5 \"Descargar\" requests the preselected month and saves the response body under the server's name", async () => {
    const user = userEvent.setup();
    serveFile({ "content-disposition": `attachment; filename="${CUPS}-2026-08.csv"` });
    render(supplyWith());

    await openReady(user);
    await user.click(downloadButton());

    await waitFor(() => expect(triggerBrowserDownload).toHaveBeenCalledTimes(1));
    expect(axiosGet).toHaveBeenCalledTimes(1);
    expect(axiosGet).toHaveBeenCalledWith(CSV_URL, { responseType: "blob", params: { month: "2026-08" } });
    // The body unchanged: the very Blob the response carried.
    expect(vi.mocked(triggerBrowserDownload).mock.calls[0][0]).toBe(csv);
    expect(vi.mocked(triggerBrowserDownload).mock.calls[0][1]).toBe(`${CUPS}-2026-08.csv`);
  });

  it("UI-SUP-031 AC5 after changing the month, it requests the month selected, named {CUPS}-{YYYY-MM}.csv when the response names none", async () => {
    const user = userEvent.setup();
    serveFile({});
    render(supplyWith());

    await openReady(user);
    await chooseMonth(user, "Diciembre de 2025 · 700 de 744 horas");
    await user.click(downloadButton());

    await waitFor(() => expect(triggerBrowserDownload).toHaveBeenCalledWith(csv, `${CUPS}-2025-12.csv`));
    expect(axiosGet).toHaveBeenCalledWith(CSV_URL, { responseType: "blob", params: { month: "2025-12" } });
  });
});

describe("UI-SUP-032 a failure stays in the overlay; a success closes it (#457)", () => {
  it("UI-SUP-032 AC7 a coded refusal shows the catalogue's message as visible text, and the overlay stays open", async () => {
    const user = userEvent.setup();
    axiosGet.mockRejectedValue(blobError(403, "USER_PASSWORD_CHANGE_REQUIRED"));
    render(supplyWith());

    await openReady(user);
    await user.click(downloadButton());

    expect(await within(dialog()).findByRole("alert")).toHaveTextContent(
      "Por seguridad, debes cambiar tu contraseña antes de continuar.",
    );
    expect(monthField()).toHaveTextContent("Agosto de 2026 · completo");
    expect(downloadButton()).toBeEnabled();
    expect(triggerBrowserDownload).not.toHaveBeenCalled();
  });

  it("UI-SUP-032 AC7 a refusal the catalogue does not word names the month that failed", async () => {
    const user = userEvent.setup();
    axiosGet.mockRejectedValue(blobError(500));
    render(supplyWith());

    await openReady(user);
    await user.click(downloadButton());

    expect(await within(dialog()).findByRole("alert")).toHaveTextContent(
      "No se pudo descargar la curva horaria de agosto de 2026. Inténtalo de nuevo.",
    );
    expect(dialog()).toBeInTheDocument();
  });

  it("UI-SUP-032 AC7 changing the month after a failure clears the message", async () => {
    const user = userEvent.setup();
    axiosGet.mockRejectedValue(blobError(500));
    render(supplyWith());

    await openReady(user);
    await user.click(downloadButton());
    await within(dialog()).findByRole("alert");
    await chooseMonth(user, "Julio de 2026 · completo");

    expect(within(dialog()).queryByRole("alert")).not.toBeInTheDocument();
  });

  it("UI-SUP-032 AC7 a success closes the overlay and returns focus to the section's button", async () => {
    const user = userEvent.setup();
    serveFile();
    render(supplyWith());

    await openReady(user);
    await user.click(downloadButton());

    await waitFor(() => expect(screen.queryByRole("dialog", { hidden: true })).not.toBeInTheDocument());
    await waitFor(() => expect(within(curveSection()!).getByRole("button", { name: OPEN })).toHaveFocus());
  });

  it("UI-SUP-032 AC6 in flight, the button shows progress, a second press sends nothing, and nothing closes the overlay", async () => {
    const user = userEvent.setup();
    let answer!: (value: { data: Blob; headers: Record<string, string> }) => void;
    axiosGet.mockReturnValue(new Promise((resolve) => (answer = resolve)));
    render(supplyWith());

    const opened = await openReady(user);
    await user.click(downloadButton());

    await waitFor(() => expect(downloadButton()).toHaveTextContent("Descargando…"));
    expect(downloadButton()).toBeDisabled();
    expect(within(opened).getByRole("progressbar")).toBeInTheDocument();
    // A press that reaches the button anyway.
    fireEvent.click(downloadButton());
    expect(axiosGet).toHaveBeenCalledTimes(1);

    expect(within(opened).getByRole("button", { name: "Cancelar" })).toBeDisabled();
    expect(monthField()).toHaveAttribute("aria-disabled", "true");
    fireEvent.keyDown(opened, { key: "Escape" });
    expect(screen.getByRole("dialog", { name: OPEN })).toBe(opened);
    await pressBack();
    expect(screen.getByRole("dialog", { name: OPEN })).toBe(opened);

    await act(async () => answer({ data: csv, headers: {} }));
    await waitFor(() => expect(screen.queryByRole("dialog", { hidden: true })).not.toBeInTheDocument());
    expect(axiosGet).toHaveBeenCalledTimes(1);
  });
});

describe("UI-OVL-001 the download overlay is a bottom sheet below md (#457)", () => {
  it("UI-OVL-001 AC9 below md it is a bottom sheet, and back closes it", async () => {
    stubViewport(390);
    const user = userEvent.setup();
    render(supplyWith());

    const opened = await openDialog(user);

    expect(opened).toHaveClass("MuiDrawer-paperAnchorBottom");
    await pressBack();
    await waitFor(() => expect(screen.queryByRole("dialog", { hidden: true })).not.toBeInTheDocument());
  });

  it("UI-OVL-001 from md up it is a modal dialog", async () => {
    stubViewport(1440);
    const user = userEvent.setup();
    render(supplyWith());

    expect(await openDialog(user)).toHaveClass("MuiDialog-paper");
  });
});
