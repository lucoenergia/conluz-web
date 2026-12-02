import type { Meta, StoryObj } from "@storybook/react-vite";
import { Box } from "@mui/material";
import { SEPTEMBER_2026_DAILY_VIEW } from "../../design-system/fixtures/consumptionViews";
import { CONSUMPTION_EVOLUTION_COPY, CONSUMPTION_LOOK } from "./consumptionSeries";
import { slotDetail } from "./evolutionChartOptions";
import { EnergyEvolutionRows } from "./EnergyEvolutionRows";

/** A day of the consumption view. */
type Slot = (typeof SEPTEMBER_2026_DAILY_VIEW.slots)[number];

const meta = {
  title: "Charts/EnergyEvolutionRows",
  // Rows are generic in their slot; the stories pass the consumption view's slots.
  component: EnergyEvolutionRows<Slot>,
} satisfies Meta<typeof EnergyEvolutionRows<Slot>>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Below sm the evolution card draws rows instead of a chart: a phone-wide frame. */
export const DayByDay: Story = {
  tags: ["design-sync"],
  decorators: [
    (Story) => (
      <Box sx={{ width: 390 }}>
        <Story />
      </Box>
    ),
  ],
  args: {
    slots: SEPTEMBER_2026_DAILY_VIEW.slots.slice(9, 24),
    look: CONSUMPTION_LOOK,
    scaleEnd: SEPTEMBER_2026_DAILY_VIEW.rowScale.energyKWh,
    header: CONSUMPTION_EVOLUTION_COPY.rowHeader,
    listLabel: CONSUMPTION_EVOLUTION_COPY.rowsLabel("día"),
    detail: (slot) => slotDetail(slot, CONSUMPTION_LOOK, []),
  },
};
