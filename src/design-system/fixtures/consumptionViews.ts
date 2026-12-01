import { toConsumptionSeriesView } from "../../components/evolution/consumptionSeries";
import { LAST_12, LATEST, resolvePeriod, type Anchor, type PeriodSelection, type PresetDefinition } from "../../components/period/historicalPeriod";
import { LAST_12_MONTHS_TO_SEPTEMBER_2026_CONSUMPTION, SEPTEMBER_2026_DAILY_CONSUMPTION } from "./consumption";

/**
 * The evolution views the consumption fixtures turn into, through the app's own
 * period resolution and series mapping, so a story's chart and rows read
 * exactly what the page would.
 */

const SEPTEMBER_2026: Anchor = { kind: "month", month: { year: 2026, month: 9 } };

const periodOf = (selection: PeriodSelection, presets: readonly PresetDefinition[]) => {
  const resolution = resolvePeriod(SEPTEMBER_2026, selection, presets);
  if (resolution.status !== "ok") throw new Error(`${selection.kind} must resolve to a period from September 2026`);
  return resolution.period;
};

/** September 2026, day by day. */
export const SEPTEMBER_2026_DAILY_VIEW = toConsumptionSeriesView(periodOf({ kind: "latest" }, [LATEST]), {
  kind: "membershipDaily",
  buckets: [...SEPTEMBER_2026_DAILY_CONSUMPTION],
});

/** October 2025 to September 2026, month by month. */
export const LAST_12_MONTHS_TO_SEPTEMBER_2026_VIEW = toConsumptionSeriesView(periodOf({ kind: "last12" }, [LAST_12]), {
  kind: "membershipMonthly",
  buckets: [...LAST_12_MONTHS_TO_SEPTEMBER_2026_CONSUMPTION],
});
