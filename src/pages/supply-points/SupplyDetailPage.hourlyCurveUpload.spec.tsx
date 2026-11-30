import "@testing-library/jest-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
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
import { VISIBLE } from "../../test/visibleText";
import { routeRequests, type RequestConfig, type RequestRouter } from "../../test/requestRouter";
import type { RestErrorDetail, SupplyResponse } from "../../api/models";

// Tier 2 for the upload and the months listing: the request the upload sends,
// and whether the listing is read again afterwards (UI-SUP-035), are the
// subject. Every other read is mocked in tier 1 below.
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

import { useSupplyInActiveCommunity } from "./useSupplyInActiveCommunity";
import { usePlantInActiveCommunity } from "../production/usePlantInActiveCommunity";
import {
  getSupplyEnergyMetrics,
  useGetPartitionCoefficientHistory,
  useGetSupplyEnergyMetrics,
  type getPartitionCoefficientHistory,
} from "../../api/supplies/supplies";
import { getCommunityById, useGetCommunityById } from "../../api/communities/communities";
import { SupplyDetailPage } from "./SupplyDetailPage";
import { AUGUST_2026, derivedSupplyFigures } from "../historical-analysis/historicalAnalysis.testData";

const SUPPLY_ID = "supply-1";
const COMMUNITY_ID = "community-a";
const IMPORT_URL = `/api/v1/supplies/${SUPPLY_ID}/consumption/hourly/import`;
const MONTHS_URL = `/api/v1/supplies/${SUPPLY_ID}/consumption/datadis/hourly/months`;

const SECTION = "Curva horaria";
const UPLOAD = "Subir curva horaria";
const DOWNLOAD = "Descargar curva horaria";
const PICKER = "Seleccionar fichero CSV";

const ACCEPTED_FORMAT = "Por ahora solo se admiten ficheros descargados de e-distribución.";
const GUIDE = [
  "Entra en el área privada de e-distribución.",
  "Abre la curva de consumo y elige «Datos horarios» con «Todas las magnitudes de energía».",
  "Descarga el fichero CSV y súbelo aquí.",
];
const DATADIS_NOTE =
  "Las horas de los últimos 24 meses se volverán a sustituir por los datos de Datadis en la próxima sincronización si Datadis los tiene.";
const INVALID_ENTRIES = "El fichero tiene filas o días no válidos.";
const FIRST_ENTRIES_ONLY = "Se muestran como máximo los 20 primeros.";

/** October 2026: 31 days, one of them 25 hours long, so 745 hours (AC11). */
const OCTOBER_2026 = { startDate: "2026-10-01T00:00:00+02:00", endDate: "2026-11-01T00:00:00+01:00", hours: 745 };
const OCTOBER_RESULT = "Se han guardado 745 horas, del 1 de octubre de 2026 al 31 de octubre de 2026.";

/** A community admin's view of another member's supply, with the upload (lucoenergia/conluz#643). */
const supply = () =>
  buildSupply({
    id: SUPPLY_ID,
    name: "Casa de Lucía",
    code: "ES0021000000000000AA",
    enabled: true,
    plant: null,
    community: { id: COMMUNITY_ID, name: "Sol Común" },
    user: { id: "another-member" },
    ownerRecord: buildMemberRecord({ fullName: "Lucía Martínez Soler" }),
    capabilities: buildSupplyCapabilities({ canRead: true, canEdit: true, canImportHourlyCurve: true }),
  });

function render(read: SupplyResponse = supply()) {
  vi.mocked(useSupplyInActiveCommunity).mockReturnValue({
    supply: read,
    isLoading: false,
    isNotFound: false,
    error: null,
    refetch: vi.fn(),
  });
  vi.mocked(usePlantInActiveCommunity).mockReturnValue({
    plant: undefined,
    isLoading: false,
    isNotFound: false,
    error: null,
    refetch: vi.fn(),
  });
  vi.mocked(useGetSupplyEnergyMetrics).mockReturnValue(
    query.success<typeof getSupplyEnergyMetrics>(derivedSupplyFigures(read, { period: AUGUST_2026 })),
  );
  vi.mocked(useGetPartitionCoefficientHistory).mockReturnValue(query.success<typeof getPartitionCoefficientHistory>([]));
  vi.mocked(useGetCommunityById).mockReturnValue(
    query.success<typeof getCommunityById>(
      buildCommunity({ id: COMMUNITY_ID, capabilities: buildCommunityCapabilities({ canRead: true }) }),
    ),
  );
  return renderWithProviders(<SupplyDetailPage />, { route: `/supply-points/${SUPPLY_ID}`, activeCommunityId: COMMUNITY_ID });
}

type User = ReturnType<typeof userEvent.setup>;

const curveSection = () => screen.getByRole("region", { name: SECTION });
const dialog = () => screen.getByRole("dialog", { name: UPLOAD });
const submitButton = () => within(dialog()).getByRole("button", { name: /^(Subir|Subiendo…)$/ });
const csvFile = (name = "curva-octubre.csv") =>
  new File(["CUPS;Fecha;Hora;AE_kWh;AS_KWh;AE_AUTOCONS_kWh;REAL/ESTIMADO\r\n"], name, { type: "text/csv" });

async function openUpload(user: User) {
  await user.click(within(curveSection()).getByRole("button", { name: UPLOAD }));
  const opened = await screen.findByRole("dialog", { name: UPLOAD });
  await act(() => overlayHistorySettled());
  return opened;
}

const chooseFile = (user: User, file = csvFile()) => user.upload(within(dialog()).getByLabelText(PICKER), file);

/** Opens the overlay, chooses a file and sends it. */
async function upload(user: User, file = csvFile()) {
  await openUpload(user);
  await chooseFile(user, file);
  await user.click(submitButton());
}

/** A refused upload, as axios rejects with it: the RestError body, top-level message included. */
function refusal(status: number, errors: Partial<RestErrorDetail>[], message = "raw backend summary") {
  const error = apiError(status);
  error.response.data = { status, message, errors: errors.map((detail) => ({ message: "raw backend message", ...detail })) };
  return error;
}

const rowEntry = (line: string, detail: Partial<RestErrorDetail>): Partial<RestErrorDetail> => ({
  ...detail,
  params: { line, ...detail.params },
});

let router: RequestRouter;
/** What the upload answers; a test replaces it before sending. */
let answerUpload: (config: RequestConfig) => unknown;

const importRequests = () => router.requests.filter((request) => request.url === IMPORT_URL);
const monthsRequests = () => router.requests.filter((request) => request.url === MONTHS_URL).length;

beforeEach(() => {
  vi.clearAllMocks();
  stubViewport(1280);
  answerUpload = () => OCTOBER_2026;
  router = routeRequests([
    { method: "POST", url: IMPORT_URL, respond: (config) => answerUpload(config) },
    {
      method: "GET",
      url: MONTHS_URL,
      respond: () => [buildSupplyDatadisConsumptionMonth({ month: "2026-10", hoursWithData: 745, expectedHours: 745 })],
    },
  ]);
  mockCustomInstance.mockImplementation(router.handle);
});

afterEach(async () => {
  // An overlay left open gives its history entry back on unmount.
  cleanup();
  await act(() => overlayHistorySettled());
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("UI-SUP-033 the upload says which files it takes before the picker, and sends only that format (#463)", () => {
  it("UI-SUP-033 AC3 on open, the accepted format, the guide and the Datadis note are visible text above the file picker", async () => {
    const user = userEvent.setup();
    render();

    const opened = await openUpload(user);

    const picker = within(opened).getByRole("button", { name: PICKER });
    for (const text of [ACCEPTED_FORMAT, ...GUIDE, DATADIS_NOTE]) {
      const node = within(opened).getByText(text);
      expect(node).toBeVisible();
      expect(node.compareDocumentPosition(picker) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    }
    // The three steps, in order, as a numbered list.
    expect(within(within(opened).getByRole("list")).getAllByRole("listitem").map((item) => item.textContent)).toEqual(GUIDE);
    // No tooltip carries any of it.
    expect(within(opened).queryByRole("tooltip")).not.toBeInTheDocument();
  });

  it("UI-SUP-033 AC5 offers no format to choose", async () => {
    const user = userEvent.setup();
    render();

    const opened = await openUpload(user);

    expect(within(opened).queryByRole("combobox")).not.toBeInTheDocument();
    expect(within(opened).queryByRole("radio")).not.toBeInTheDocument();
    expect(within(opened).queryByRole("listbox")).not.toBeInTheDocument();
  });

  it("UI-SUP-033 AC4 \"Subir\" is disabled until a file is chosen, whose name is then shown", async () => {
    const user = userEvent.setup();
    render();
    await openUpload(user);

    expect(submitButton()).toBeDisabled();

    await chooseFile(user);

    expect(submitButton()).toBeEnabled();
    expect(within(dialog()).getByText("curva-octubre.csv")).toBeVisible();
  });

  it("UI-SUP-033 AC5 sends format=EDISTRIBUCION as a query parameter and the file as the only part of the body", async () => {
    const user = userEvent.setup();
    render();

    await upload(user);

    await waitFor(() => expect(importRequests()).toHaveLength(1));
    const [request] = importRequests();
    expect(request.method).toBe("POST");
    expect(request.params).toEqual({ format: "EDISTRIBUCION" });
    const body = request.data as FormData;
    expect(body).toBeInstanceOf(FormData);
    expect([...body.keys()]).toEqual(["file"]);
    expect((body.get("file") as File).name).toBe("curva-octubre.csv");
  });
});

describe("UI-OVL-002 the upload stays open while it is sent (#463)", () => {
  it("UI-OVL-002 AC6 the button shows progress, a second press sends nothing, and Escape, back and Cancelar do not close it", async () => {
    const user = userEvent.setup();
    let release: (value: unknown) => void = () => {};
    answerUpload = () => new Promise((resolve) => (release = resolve));
    render();

    await upload(user);

    await waitFor(() => expect(submitButton()).toHaveTextContent("Subiendo…"));
    expect(submitButton()).toBeDisabled();
    fireEvent.click(submitButton());
    expect(within(dialog()).getByRole("button", { name: "Cancelar" })).toBeDisabled();
    expect(within(dialog()).getByRole("button", { name: PICKER })).toHaveAttribute("aria-disabled", "true");

    const opened = dialog();
    fireEvent.keyDown(opened, { key: "Escape" });
    await pressBack();
    await act(() => overlayHistorySettled());
    expect(screen.getByRole("dialog", { name: UPLOAD })).toBe(opened);
    expect(importRequests()).toHaveLength(1);

    await act(async () => release(OCTOBER_2026));
    expect(await within(dialog()).findByText(OCTOBER_RESULT, VISIBLE)).toBeVisible();
  });
});

describe("UI-SUP-034 a refused file stays chosen, with the reason for each invalid row or day (#463)", () => {
  const THREE_ENTRIES = [
    rowEntry("27", { code: "HOURLY_CURVE_FILE_VALUE_INVALID", params: { column: "AE_kWh", value: "-0,120" } }),
    rowEntry("3", { code: "HOURLY_CURVE_FILE_CUPS_MISMATCH" }),
    rowEntry("15", { code: "HOURLY_CURVE_FILE_HOUR_INVALID", params: { value: "0" } }),
  ];
  const THREE_LINES = [
    "Línea 27: «-0,120» no es un valor válido de consumo de la red (AE_kWh): tiene que ser un número igual o mayor que cero, con coma decimal.",
    "Línea 3: El CUPS no es el de este punto de suministro.",
    "Línea 15: «0» no es una hora válida: tiene que ser un número entero desde 1.",
  ];
  const errorLines = () =>
    within(within(dialog()).getByRole("list", { name: "Errores del fichero" }))
      .getAllByRole("listitem")
      .map((item) => item.textContent);

  it("UI-SUP-034 AC7 shows the app's summary and one line per entry, in the order received, and keeps the file", async () => {
    const user = userEvent.setup();
    answerUpload = () => {
      throw refusal(400, THREE_ENTRIES, "The file has 3 invalid rows or days.");
    };
    render();

    await upload(user);

    const alert = await within(dialog()).findByRole("alert");
    expect(alert).toHaveTextContent(INVALID_ENTRIES);
    expect(errorLines()).toEqual(THREE_LINES);
    // The server's summary, in the browser's language, is never shown.
    expect(dialog()).not.toHaveTextContent("The file has 3 invalid rows or days.");
    expect(dialog()).not.toHaveTextContent("raw backend message");
    expect(alert).not.toHaveTextContent(FIRST_ENTRIES_ONLY);
    // Still open, the file still chosen and ready to send again.
    expect(within(dialog()).getByText("curva-octubre.csv")).toBeVisible();
    expect(submitButton()).toBeEnabled();
  });

  it("UI-SUP-034 AC7 choosing another file clears the refusal", async () => {
    const user = userEvent.setup();
    answerUpload = () => {
      throw refusal(400, THREE_ENTRIES);
    };
    render();
    await upload(user);
    await within(dialog()).findByRole("alert");

    await chooseFile(user, csvFile("curva-corregida.csv"));

    expect(within(dialog()).queryByRole("alert")).not.toBeInTheDocument();
    expect(within(dialog()).queryByRole("list", { name: "Errores del fichero" })).not.toBeInTheDocument();
    expect(within(dialog()).getByText("curva-corregida.csv")).toBeVisible();
  });

  it.each([
    [20, true],
    [19, false],
  ])("UI-SUP-034 with %i entries, says whether only the first ones are listed: %s", async (count, truncated) => {
    const user = userEvent.setup();
    const entries = Array.from({ length: count }, (_, index) =>
      rowEntry(String(index + 2), { code: "HOURLY_CURVE_FILE_ROW_MALFORMED" }),
    );
    answerUpload = () => {
      throw refusal(400, entries, "The file has 35 invalid rows or days; the first 20 are listed.");
    };
    render();

    await upload(user);

    const alert = await within(dialog()).findByRole("alert");
    expect(errorLines()).toHaveLength(count);
    expect(alert).toHaveTextContent(truncated ? `${INVALID_ENTRIES} ${FIRST_ENTRIES_ONLY}` : INVALID_ENTRIES);
    if (!truncated) expect(alert).not.toHaveTextContent(FIRST_ENTRIES_ONLY);
    // No count is ever derived from the entries, nor taken from the server's summary.
    expect(alert).not.toHaveTextContent(/\b(19|20|35) (filas|errores)/);
  });

  it.each<[string, number, Partial<RestErrorDetail>, string]>([
    [
      "AC8 another format",
      400,
      { code: "HOURLY_CURVE_FILE_HEADER_INVALID", params: { format: "EDISTRIBUCION" } },
      "Solo se admiten ficheros horarios descargados de e-distribución. Descárgalo desde «Datos horarios» con «Todas las magnitudes de energía».",
    ],
    [
      "an empty file",
      400,
      { code: "HOURLY_CURVE_FILE_EMPTY" },
      "El fichero no tiene ninguna hora: está vacío o solo tiene la cabecera.",
    ],
    [
      "AC9 a file over the limit",
      413,
      { code: "REQUEST_PAYLOAD_TOO_LARGE", params: { maxFileSizeBytes: "10485760" } },
      "El fichero es demasiado grande: puede ocupar como máximo 10 MB.",
    ],
    [
      "AC10 a store that failed part way",
      500,
      { code: "HOURLY_CURVE_WRITE_FAILED" },
      "No se ha podido guardar el fichero completo. Vuelve a subir el mismo fichero: hacerlo de nuevo es seguro.",
    ],
    ["a refusal with no code", 500, {}, "No se ha podido subir la curva horaria. Inténtalo de nuevo."],
  ])("UI-SUP-034 %s shows its own message, with no line list, and keeps the file", async (_case, status, detail, message) => {
    const user = userEvent.setup();
    answerUpload = () => {
      throw refusal(status, [detail]);
    };
    render();

    await upload(user);

    expect(await within(dialog()).findByRole("alert")).toHaveTextContent(message);
    expect(within(dialog()).queryByRole("list", { name: "Errores del fichero" })).not.toBeInTheDocument();
    expect(dialog()).not.toHaveTextContent("raw backend");
    expect(within(dialog()).getByText("curva-octubre.csv")).toBeVisible();
  });
});

describe("UI-SUP-035 a stored file shows what was stored and refreshes the curve's reads (#463)", () => {
  it("UI-SUP-035 AC11 shows the hours and the period's first and last day, with \"Cerrar\" alone", async () => {
    const user = userEvent.setup();
    render();

    await upload(user);

    expect(await within(dialog()).findByText(OCTOBER_RESULT, VISIBLE)).toBeVisible();
    // One control named "Cerrar" (UI-OVL-010), and nothing to send again.
    expect(within(dialog()).getAllByRole("button").map((button) => button.textContent)).toEqual(["Cerrar"]);
  });

  it("UI-SUP-035 AC11 \"Cerrar\" closes the overlay and returns focus to \"Subir curva horaria\"", async () => {
    const user = userEvent.setup();
    render();
    await upload(user);
    await within(dialog()).findByText(OCTOBER_RESULT, VISIBLE);

    await user.click(within(dialog()).getByRole("button", { name: "Cerrar" }));

    await waitFor(() => expect(screen.queryByRole("dialog", { name: UPLOAD })).not.toBeInTheDocument());
    await waitFor(() => expect(within(curveSection()).getByRole("button", { name: UPLOAD })).toHaveFocus());
  });

  it("UI-SUP-035 AC12 after a stored file, opening the download reads the months listing again", async () => {
    const user = userEvent.setup();
    render();
    await user.click(within(curveSection()).getByRole("button", { name: DOWNLOAD }));
    await screen.findByRole("dialog", { name: DOWNLOAD });
    await waitFor(() => expect(monthsRequests()).toBe(1));
    await user.click(within(screen.getByRole("dialog", { name: DOWNLOAD })).getByRole("button", { name: "Cancelar" }));
    await waitFor(() => expect(screen.queryByRole("dialog", { name: DOWNLOAD })).not.toBeInTheDocument());
    await act(() => overlayHistorySettled());

    await upload(user);
    await within(dialog()).findByText(OCTOBER_RESULT, VISIBLE);
    await user.click(within(dialog()).getByRole("button", { name: "Cerrar" }));
    await waitFor(() => expect(screen.queryByRole("dialog", { name: UPLOAD })).not.toBeInTheDocument());
    await act(() => overlayHistorySettled());
    await user.click(within(curveSection()).getByRole("button", { name: DOWNLOAD }));
    await screen.findByRole("dialog", { name: DOWNLOAD });

    await waitFor(() => expect(monthsRequests()).toBe(2));
  });
});

describe("UI-OVL-001 the upload: a sheet below md, a dialog from md up (#463)", () => {
  it.each([
    [899, "MuiDrawer-paperAnchorBottom"],
    [900, "MuiDialog-paper"],
  ])("UI-OVL-001 AC13 at %i px it renders as %s, with every fixed text visible", async (width, paperClass) => {
    stubViewport(width);
    const user = userEvent.setup();
    render();

    const opened = await openUpload(user);

    expect(opened).toHaveClass(paperClass);
    for (const text of [ACCEPTED_FORMAT, ...GUIDE, DATADIS_NOTE]) expect(within(opened).getByText(text)).toBeVisible();
  });
});
