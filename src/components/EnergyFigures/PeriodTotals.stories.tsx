import type { Meta, StoryObj } from "@storybook/react-vite";
import { Box } from "@mui/material";
import {
  SEPTEMBER_PLANT_SUPPLY_TOTALS,
  SEPTEMBER_SUPPLY_METRICS,
  SEPTEMBER_UNPRICED_METRICS,
} from "../../design-system/fixtures/energyMetrics";
import { PeriodTotals } from "./PeriodTotals";

const meta = {
  title: "Energy figures/PeriodTotals",
  component: PeriodTotals,
  decorators: [
    (Story) => (
      <Box sx={{ width: "100%" }}>
        <Story />
      </Box>
    ),
  ],
  args: { metrics: SEPTEMBER_SUPPLY_METRICS, isPlantSupply: false },
} satisfies Meta<typeof PeriodTotals>;

export default meta;
type Story = StoryObj<typeof meta>;

export const MemberSupply: Story = { tags: ["design-sync"] };

export const PlantSupply: Story = { tags: ["design-sync"], args: { metrics: SEPTEMBER_PLANT_SUPPLY_TOTALS, isPlantSupply: true } };

export const Unpriced: Story = { tags: ["design-sync"], args: { metrics: SEPTEMBER_UNPRICED_METRICS } };
