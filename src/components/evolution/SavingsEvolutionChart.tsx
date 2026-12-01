import type { FC } from "react";
import Chart from "react-apexcharts";
import { ChartScrollArea } from "./ChartScrollArea";
import type { EvolutionChartProps } from "./EnergyEvolutionChart";
import { savingsChartOptions } from "./evolutionChartOptions";
import type { SeriesLook } from "./evolutionSeries";

/** Draws the savings chart exactly as the view says, for a series that has savings. */
export const SavingsEvolutionChart: FC<EvolutionChartProps & { savings: NonNullable<SeriesLook<string>["savings"]> }> = ({
  view,
  look,
  savings,
  extraLines,
}) => (
  <ChartScrollArea minWidth={view.minChartWidth}>
    <Chart type="bar" height={160} width="100%" options={savingsChartOptions(view, look, savings, extraLines)} series={view.savingsSeries} />
  </ChartScrollArea>
);
