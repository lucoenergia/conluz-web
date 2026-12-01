import type { Meta, StoryObj } from "@storybook/react-vite";
import { SEPTEMBER_2026_DAILY_CONSUMPTION } from "../../design-system/fixtures/consumption";
import { LATEST, resolvePeriod } from "../period/historicalPeriod";
import { CONSUMPTION_LOOK, toConsumptionSeriesView } from "./consumptionSeries";
import { EnergyEvolutionChart } from "./EnergyEvolutionChart";

const september = resolvePeriod({ kind: "month", month: { year: 2026, month: 9 } }, { kind: "latest" }, [LATEST]);
if (september.status !== "ok") throw new Error("September 2026 must resolve to a period");

const meta = {
  title: "Charts/EnergyEvolutionChart",
  component: EnergyEvolutionChart,
} satisfies Meta<typeof EnergyEvolutionChart>;

export default meta;
type Story = StoryObj<typeof meta>;

export const DayByDay: Story = {
  tags: ["design-sync"],
  args: {
    view: toConsumptionSeriesView(september.period, { kind: "membershipDaily", buckets: [...SEPTEMBER_2026_DAILY_CONSUMPTION] }),
    look: CONSUMPTION_LOOK,
    extraLines: [],
  },
};
