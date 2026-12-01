import type { Meta, StoryObj } from "@storybook/react-vite";
import { Box } from "@mui/material";
import { SEPTEMBER_2026_DAILY_VIEW } from "../../design-system/fixtures/consumptionViews";
import { CONSUMPTION_LOOK } from "./consumptionSeries";
import { SavingsEvolutionChart } from "./SavingsEvolutionChart";

const meta = {
  title: "Charts/SavingsEvolutionChart",
  component: SavingsEvolutionChart,
} satisfies Meta<typeof SavingsEvolutionChart>;

export default meta;
type Story = StoryObj<typeof meta>;

export const DayByDay: Story = {
  tags: ["design-sync"],
  decorators: [
    (Story) => (
      <Box sx={{ width: "100%" }}>
        <Story />
      </Box>
    ),
  ],
  args: { view: SEPTEMBER_2026_DAILY_VIEW, look: CONSUMPTION_LOOK, savings: CONSUMPTION_LOOK.savings, extraLines: [] },
};
