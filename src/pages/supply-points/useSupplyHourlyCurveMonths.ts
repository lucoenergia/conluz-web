import { useGetSupplyDatadisConsumptionHourlyMonths } from "../../api/supplies/supplies";
import type { SupplyDatadisConsumptionMonthResponse, SupplyResponse } from "../../api/models";

export type SupplyHourlyCurveMonths =
  | { status: "loading" }
  | { status: "error"; retry: () => void }
  /** Newest first, as the server lists them; empty when the supply has no hourly record. */
  | { status: "ready"; months: SupplyDatadisConsumptionMonthResponse[] };

/**
 * The months of the supply's hourly Datadis curve that hold records, with how
 * complete each one is (#457). Its cost grows with the supply's history, so it
 * is read only by the download overlay, once per opening (UI-SUP-031): it is
 * never stale while the overlay stays open, so choosing a month, a failed
 * download or its retry ask nothing, and it is dropped from the cache when the
 * overlay closes, so the next opening reads it again.
 *
 * Asks only for a supply useSupplyInActiveCommunity has admitted, under the
 * same keyed Outlet.
 */
export function useSupplyHourlyCurveMonths(supply: SupplyResponse): SupplyHourlyCurveMonths {
  const query = useGetSupplyDatadisConsumptionHourlyMonths(supply.id, {
    query: { staleTime: Infinity, gcTime: 0, refetchOnWindowFocus: false, refetchOnReconnect: false },
  });

  if (query.isError) return { status: "error", retry: () => void query.refetch() };
  if (!query.isSuccess) return { status: "loading" };
  return { status: "ready", months: query.data };
}
