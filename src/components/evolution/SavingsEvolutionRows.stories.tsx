import type { Meta, StoryObj } from "@storybook/react-vite";
import { Box } from "@mui/material";
import { SEPTEMBER_2026_DAILY_VIEW } from "../../design-system/fixtures/consumptionViews";
import { CONSUMPTION_EVOLUTION_COPY, CONSUMPTION_LOOK } from "./consumptionSeries";
import { SavingsEvolutionRows } from "./SavingsEvolutionRows";

/** A day of the consumption view. */
type Slot = (typeof SEPTEMBER_2026_DAILY_VIEW.slots)[number];

const meta = {
  title: "Charts/SavingsEvolutionRows",
  // Rows are generic in their slot; the stories pass the consumption view's slots.
  component: SavingsEvolutionRows<Slot>,
} satisfies Meta<typeof SavingsEvolutionRows<Slot>>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Below sm the savings chart becomes rows: a phone-wide frame. */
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
    color: CONSUMPTION_LOOK.savings.color,
    scaleEnd: SEPTEMBER_2026_DAILY_VIEW.rowScale.savingsEur,
    listLabel: CONSUMPTION_EVOLUTION_COPY.savingsRowsLabel("día"),
  },
};
