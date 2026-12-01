import type { EstimatedPriceResponse, MembershipEnergyMetricsResponse, SupplyEnergyMetricsResponse } from "../../api/models";
import { buildMembershipEnergyMetrics } from "../../test/fixtures";
import { SPORTS_CENTRE_ROOF_SUPPLY, TORRENT_HOME_SUPPLY } from "./supplies";

/**
 * Fictional energy figures for September 2026, shaped like GET
 * …/supplies/{supplyId}/energy-metrics and …/memberships/{userId}/energy-metrics.
 */

const SEPTEMBER_2026 = { startDate: "2026-09-01T00:00:00+02:00", endDate: "2026-10-01T00:00:00+02:00" };

/** One supply's month with every hour measured, priced at the estimate. */
export const SEPTEMBER_SUPPLY_METRICS: SupplyEnergyMetricsResponse = {
  supply: { id: TORRENT_HOME_SUPPLY.id, code: TORRENT_HOME_SUPPLY.code, name: TORRENT_HOME_SUPPLY.name },
  period: SEPTEMBER_2026,
  coverage: { hoursWithData: 720, expectedHours: 720 },
  energy: { totalConsumptionKWh: 312, gridImportKWh: 181, selfConsumptionKWh: 131, surplusKWh: 64, assignedProductionKWh: 195 },
  savings: { amountEur: 19.65, tariffSource: "ESTIMATE", estimatedPrice: { eurPerKWh: 0.15 } },
  selfSufficiencyRatio: 0.42,
  selfConsumptionRatio: 0.67,
  selfConsumptionRatioStatus: "AVAILABLE",
  selfConsumptionRatioBasis: { selfConsumptionKWh: 131, assignedProductionKWh: 195, excludedPlantSupplyCount: 0 },
};

/** The same supply, whose month left nothing for the grid: it used all it was assigned. */
export const SEPTEMBER_USED_EVERYTHING_METRICS: SupplyEnergyMetricsResponse = {
  ...SEPTEMBER_SUPPLY_METRICS,
  energy: { totalConsumptionKWh: 160, gridImportKWh: 0, selfConsumptionKWh: 160, surplusKWh: 0, assignedProductionKWh: 160 },
  selfSufficiencyRatio: 1,
  selfConsumptionRatio: 1,
  selfConsumptionRatioBasis: { selfConsumptionKWh: 160, assignedProductionKWh: 160, excludedPlantSupplyCount: 0 },
};

/** The same supply in a month the community assigned it nothing. */
export const SEPTEMBER_NOTHING_ASSIGNED_METRICS: SupplyEnergyMetricsResponse = {
  ...SEPTEMBER_SUPPLY_METRICS,
  energy: { totalConsumptionKWh: 298, gridImportKWh: 298, selfConsumptionKWh: 0, surplusKWh: 0, assignedProductionKWh: 0 },
  selfSufficiencyRatio: 0,
  selfConsumptionRatio: null,
  selfConsumptionRatioStatus: "NOTHING_ASSIGNED",
  selfConsumptionRatioBasis: { selfConsumptionKWh: 0, assignedProductionKWh: 0, excludedPlantSupplyCount: 0 },
};

/** A plant's own supply: what it takes from the plant is never surplus, so the use ratio does not apply. */
export const SEPTEMBER_PLANT_SUPPLY_METRICS: SupplyEnergyMetricsResponse = {
  ...SEPTEMBER_SUPPLY_METRICS,
  supply: { id: SPORTS_CENTRE_ROOF_SUPPLY.id, code: SPORTS_CENTRE_ROOF_SUPPLY.code, name: SPORTS_CENTRE_ROOF_SUPPLY.name },
  energy: { totalConsumptionKWh: 84, gridImportKWh: 31, selfConsumptionKWh: 53, surplusKWh: 0, assignedProductionKWh: 53 },
  selfSufficiencyRatio: 0.63,
  selfConsumptionRatio: null,
  selfConsumptionRatioStatus: "NOT_APPLICABLE",
  selfConsumptionRatioBasis: { selfConsumptionKWh: 0, assignedProductionKWh: 0, excludedPlantSupplyCount: 0 },
};

/** The plant supply's totals, as its period table adds them up. */
export const SEPTEMBER_PLANT_SUPPLY_TOTALS: SupplyEnergyMetricsResponse = {
  ...SEPTEMBER_SUPPLY_METRICS,
  energy: { totalConsumptionKWh: 84, gridImportKWh: 31, selfConsumptionKWh: 53, surplusKWh: 0, assignedProductionKWh: 53 },
  savings: { amountEur: 7.95, tariffSource: "ESTIMATE", estimatedPrice: { eurPerKWh: 0.15 } },
};

/** A month no price could be put on. */
export const SEPTEMBER_UNPRICED_METRICS: SupplyEnergyMetricsResponse = {
  ...SEPTEMBER_SUPPLY_METRICS,
  savings: { amountEur: null, tariffSource: "ESTIMATE", estimatedPrice: null },
};

/** "Todos mis puntos": three supplies, one of them a plant's own, which the headline leaves out. */
export const SEPTEMBER_MEMBERSHIP_WITH_PLANT_METRICS: MembershipEnergyMetricsResponse = buildMembershipEnergyMetrics({
  period: SEPTEMBER_2026,
  coverage: { hoursWithData: 2160, expectedHours: 2160, suppliesWithData: 3, supplyCount: 3 },
  savings: { amountEur: 72.75, tariffSource: "ESTIMATE", estimatedPrice: { eurPerKWh: 0.15 } },
  selfSufficiencyRatio: 0.42,
  selfConsumptionRatio: 0.67,
  selfConsumptionRatioStatus: "AVAILABLE",
  energy: { totalConsumptionKWh: 1155, gridImportKWh: 670, selfConsumptionKWh: 485, surplusKWh: 239, assignedProductionKWh: 724 },
  selfConsumptionRatioBasis: { selfConsumptionKWh: 485, assignedProductionKWh: 724, excludedPlantSupplyCount: 1 },
});

/** The estimate a month's savings were priced at when the tariff was not known. */
export const LOWER_ESTIMATED_PRICE: EstimatedPriceResponse = { eurPerKWh: 0.1385 };
