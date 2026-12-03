import "@testing-library/jest-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useLocation } from "react-router";
import { renderWithProviders } from "../../test/renderWithProviders";
import { query } from "../../test/queryState";
import type { CurrentUserResponse, SupplyConsumptionBucketResponse, SupplyResponse } from "../../api/models";

// ApexCharts cannot lay out in jsdom, and the charts' drawing is not this spec's subject.
// String form: the typed one cannot express this module's default export.
vi.mock("react-apexcharts", () => ({ default: () => null }));

vi.mock(import("../../api/users/users"), async (importOriginal) => ({
  ...(await importOriginal()),
  useGetSuppliesByUserId: vi.fn(),
}));
vi.mock(import("../../api/supplies/supplies"), async (importOriginal) => ({
  ...(await importOriginal()),
  useGetSupplyEnergyMetrics: vi.fn(),
  useGetSupplyDailyConsumption: vi.fn(),
  useGetSupplyMonthlyConsumption: vi.fn(),
  useGetSupplyHourlyConsumption: vi.fn(),
}));
vi.mock(import("../../api/memberships/memberships"), async (importOriginal) => ({
  ...(await importOriginal()),
  useGetMembershipEnergyMetrics: vi.fn(),
  useGetMembershipDailyConsumption: vi.fn(),
  useGetMembershipMonthlyConsumption: vi.fn(),
  useGetMembershipHourlyConsumption: vi.fn(),
}));

let mockLoggedUser: CurrentUserResponse;
vi.mock(import("../../context/logged-user.context"), async (importOriginal) => ({
  ...(await importOriginal()),
  useLoggedUser: () => mockLoggedUser,
}));

import { getSuppliesByUserId, useGetSuppliesByUserId } from "../../api/users/users";
import {
  getSupplyDailyConsumption,
  getSupplyEnergyMetrics,
  useGetSupplyDailyConsumption,
  useGetSupplyEnergyMetrics,
  useGetSupplyHourlyConsumption,
  useGetSupplyMonthlyConsumption,
} from "../../api/supplies/supplies";
import {
  getMembershipEnergyMetrics,
  useGetMembershipDailyConsumption,
  useGetMembershipEnergyMetrics,
  useGetMembershipHourlyConsumption,
  useGetMembershipMonthlyConsumption,
} from "../../api/memberships/memberships";
import { HistoricalAnalysisPage } from "./HistoricalAnalysisPage";
import { HOME, supplyBucket, supplyGapDay } from "../../components/evolution/consumptionSeries.testData";
import {
  COMMUNITY_ID,
  SEPTEMBER_2026,
  derivedMembershipFigures,
  derivedSupplyFigures,
  member,
  membershipLatest,
  supplyLatest,
} from "./historicalAnalysis.testData";

/**
 * B: one of the caller's own supplies, out of the community since 15 July
 * 2026 (#474). Its latest month published over its active hours is July 2026
 * (SEM-001), and from the 15th on its days are gaps (SEM-005, SCS-003).
 */
const LEFT: SupplyResponse = { ...HOME, id: "own-left", name: "Almacén", code: "ES0021000000000005AA", enabled: false, statusEffectiveDate: "2026-07-15" };
const JULY_2026 = { startDate: "2026-07-01T00:00:00+02:00", endDate: "2026-08-01T00:00:00+02:00" };
const JULY_DAYS = Array.from({ length: 31 }, (_, index) => `2026/07/${String(index + 1).padStart(2, "0")}`);
const LATEST = { period: "LATEST_PUBLISHED_MONTH" };

const EXIT_NOTE = "Este punto está de baja desde el 15/07/2026. Desde ese día no tiene datos.";
const CLAMPED_TO_JULY = "Este punto tiene datos publicados hasta julio de 2026, así que hemos ajustado el periodo.";
const DAILY_TITLE = "Tu energía día a día";

type Options = { query?: { enabled?: boolean } } | undefined;
const isEnabled = (options: unknown) => (options as Options)?.query?.enabled !== false;
const isAnchorCall = (params: unknown) => typeof params === "object" && params !== null && "period" in params;

/** B's daily series: July as the backend answers it, with the days from the exit on as gaps. */
let leftDaily: SupplyConsumptionBucketResponse[];

function serve() {
  vi.mocked(useGetSuppliesByUserId).mockImplementation((_userId, options) =>
    isEnabled(options) ? query.success<typeof getSuppliesByUserId>([HOME, LEFT]) : query.disabled(),
  );
  vi.mocked(useGetMembershipEnergyMetrics).mockImplementation((_c, _u, params, options) => {
    if (!isEnabled(options)) return query.disabled();
    return query.success<typeof getMembershipEnergyMetrics>(isAnchorCall(params) ? membershipLatest(SEPTEMBER_2026) : derivedMembershipFigures());
  });
  vi.mocked(useGetSupplyEnergyMetrics).mockImplementation((supplyId, params, options) => {
    if (!isEnabled(options)) return query.disabled();
    const supply = [HOME, LEFT].find(({ id }) => id === supplyId)!;
    return query.success<typeof getSupplyEnergyMetrics>(
      isAnchorCall(params) ? supplyLatest(supply, supply === LEFT ? JULY_2026 : SEPTEMBER_2026) : derivedSupplyFigures(supply),
    );
  });
  vi.mocked(useGetSupplyDailyConsumption).mockImplementation((supplyId, _params, options) =>
    isEnabled(options)
      ? query.success<typeof getSupplyDailyConsumption>(supplyId === LEFT.id ? leftDaily : [])
      : query.disabled(),
  );
  vi.mocked(useGetSupplyMonthlyConsumption).mockReturnValue(query.disabled());
  vi.mocked(useGetSupplyHourlyConsumption).mockReturnValue(query.disabled());
  vi.mocked(useGetMembershipDailyConsumption).mockReturnValue(query.loading());
  vi.mocked(useGetMembershipMonthlyConsumption).mockReturnValue(query.disabled());
  vi.mocked(useGetMembershipHourlyConsumption).mockReturnValue(query.disabled());
}

function CurrentLocation() {
  const { search } = useLocation();
  return <div data-testid="location">{search}</div>;
}
const currentSearch = () => new URLSearchParams(screen.getByTestId("location").textContent ?? "");

function renderPage(search = "") {
  return renderWithProviders(
    <>
      <HistoricalAnalysisPage />
      <CurrentLocation />
    </>,
    { route: `/historical-analysis${search}`, activeCommunityId: COMMUNITY_ID },
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  mockLoggedUser = member();
  leftDaily = JULY_DAYS.map((date) => (date < "2026/07/15" ? supplyBucket(date) : supplyGapDay(date)));
  serve();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("UI-HIS-029 a supply that left its community says so, and has gaps from its exit on (#474)", () => {
  it("UI-HIS-029 AC3 selecting it asks its latest published month, as any supply, and shows the note under the selector", async () => {
    renderPage();
    expect(screen.queryByText(EXIT_NOTE)).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: /^Punto de suministro/ }));
    await userEvent.click(within(screen.getByRole("dialog", { name: "Punto de suministro" })).getByRole("radio", { name: /^Almacén/ }));

    const anchorCalls = vi
      .mocked(useGetSupplyEnergyMetrics)
      .mock.calls.filter(([supplyId, params, options]) => supplyId === LEFT.id && isEnabled(options) && isAnchorCall(params));
    expect(anchorCalls.length).toBeGreaterThan(0);
    expect(anchorCalls.every(([, params]) => JSON.stringify(params) === JSON.stringify(LATEST))).toBe(true);
    const note = screen.getByText(EXIT_NOTE);
    expect(note.closest("[role='note']")).not.toBeNull();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Datos de julio de 2026" })).toBeInTheDocument();
  });

  it("UI-HIS-029 shows no note for a supply in its community", () => {
    renderPage(`?supplyId=${HOME.id}`);

    expect(screen.queryByText(/está de baja desde/)).not.toBeInTheDocument();
  });

  it("UI-HIS-029 AC3 a range from 1 to 31 July 2026 shows the days from the 15th on as gaps, not an error", () => {
    renderPage(`?supplyId=${LEFT.id}&period=custom&from=2026-07-01&to=2026-07-31`);

    const card = screen.getByRole("region", { name: DAILY_TITLE });
    expect(within(card).getByText("Faltan datos del 15 al 31 de julio de 2026. Los totales suman solo los días con datos.")).toBeInTheDocument();
    expect(card).toHaveTextContent("14 de 31 días con datos; faltan 17.");
    expect(screen.getByText(EXIT_NOTE)).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("UI-HIS-029 AC3 a range in August 2026 is clamped to July 2026, and says so (UI-HIS-008)", async () => {
    renderPage(`?supplyId=${LEFT.id}&period=custom&from=2026-08-03&to=2026-08-20`);

    await waitFor(() => expect(currentSearch().get("period")).toBe("latest"));
    expect(currentSearch().has("from")).toBe(false);
    expect(screen.getByRole("heading", { name: "Datos de julio de 2026" })).toBeInTheDocument();
    const notes = screen.getAllByRole("note").map((note) => note.textContent);
    expect(notes).toContain(CLAMPED_TO_JULY);
    expect(notes).toContain(EXIT_NOTE);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
