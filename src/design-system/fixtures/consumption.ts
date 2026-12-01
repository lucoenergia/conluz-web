import type { MembershipDailyConsumptionBucketResponse, MembershipMonthlyConsumptionBucketResponse } from "../../api/models";
import { buildMembershipMonthlyConsumptionBucket } from "../../test/fixtures";

/**
 * September 2026 for "Todos mis puntos", shaped like GET …/memberships/{userId}/consumption/daily:
 * three supplies, day 14 with no record, day 22 from one supply only.
 */
export const SEPTEMBER_2026_DAILY_CONSUMPTION: readonly MembershipDailyConsumptionBucketResponse[] = Array.from(
  { length: 30 },
  (_, index): MembershipDailyConsumptionBucketResponse => {
    const day = index + 1;
    const sun = 3.2 + 2.1 * Math.sin(day / 2.3) + (day % 7 === 0 ? -1.8 : 0);
    const self = Math.max(0.6, Math.round(sun * 10) / 10);
    const grid = Math.round((9.4 - self * 0.6 + (day % 5) * 0.4) * 10) / 10;
    const surplus = Math.round(Math.max(0, sun - 2.9) * 10) / 10;
    const date = `2026/09/${String(day).padStart(2, "0")}`;
    if (day === 14) {
      return { date, time: "00:00", selfConsumptionKWh: 0, gridImportKWh: 0, surplusKWh: 0, assignedProductionKWh: 0, savingsEur: null, tariffSource: null, suppliesWithData: 0, supplyCount: 3 };
    }
    return {
      date,
      time: "00:00",
      selfConsumptionKWh: self,
      gridImportKWh: grid,
      surplusKWh: surplus,
      assignedProductionKWh: Math.round((self + surplus) * 10) / 10,
      savingsEur: Math.round(self * 0.15 * 100) / 100,
      tariffSource: "ESTIMATE",
      suppliesWithData: day === 22 ? 1 : 3,
      supplyCount: 3,
    };
  },
);

/**
 * The twelve months to September 2026 for "Todos mis puntos", shaped like GET
 * …/memberships/{userId}/consumption/monthly: three supplies, every month stored.
 */
export const LAST_12_MONTHS_TO_SEPTEMBER_2026_CONSUMPTION: readonly MembershipMonthlyConsumptionBucketResponse[] = Array.from(
  { length: 12 },
  (_, index) => {
    const month = ((8 + index) % 12) + 1;
    const year = month >= 10 ? 2025 : 2026;
    const sun = [38, 52, 81, 104, 131, 148, 162, 151, 118, 84, 49, 41][month - 1];
    const self = Math.round(sun * 0.7);
    const consumption = [345, 320, 290, 260, 245, 270, 330, 310, 255, 270, 300, 340][month - 1];
    return buildMembershipMonthlyConsumptionBucket({
      date: `${year}/${String(month).padStart(2, "0")}/01`,
      selfConsumptionKWh: self,
      gridImportKWh: consumption - self,
      surplusKWh: Math.round(sun * 0.3),
      assignedProductionKWh: sun,
      savingsEur: Math.round(self * 0.15 * 100) / 100,
      tariffSource: "ESTIMATE",
      suppliesWithData: 3,
      supplyCount: 3,
    });
  },
);
