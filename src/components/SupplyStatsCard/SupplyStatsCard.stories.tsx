import type { Meta, StoryObj } from "@storybook/react-vite";
import { Box } from "@mui/material";
import { SupplyStatsCard } from "./SupplyStatsCard";

const meta = {
  title: "Supplies and plants/SupplyStatsCard",
  component: SupplyStatsCard,
  decorators: [
    (Story) => (
      <Box sx={{ width: "100%" }}>
        <Story />
      </Box>
    ),
  ],
} satisfies Meta<typeof SupplyStatsCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  tags: ["design-sync"],
  args: { consumption: 312.5, selfconsumption: 184.2, surplus: 42.8, selfconstumptionRate: 58.9, utilizationRate: 81.1 },
};

export const NoSurplus: Story = {
  tags: ["design-sync"],
  args: { consumption: 100, selfconsumption: 40, surplus: 0, selfconstumptionRate: 40, utilizationRate: 100 },
};
