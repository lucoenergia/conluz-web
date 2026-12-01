import type { Meta, StoryObj } from "@storybook/react-vite";
import { Box } from "@mui/material";
import { LoadingSupplyStatsCard } from "./LoadingSupplyStatsCard";

const meta = {
  title: "Supplies and plants/LoadingSupplyStatsCard",
  component: LoadingSupplyStatsCard,
} satisfies Meta<typeof LoadingSupplyStatsCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  tags: ["design-sync"],
  decorators: [
    (Story) => (
      <Box sx={{ width: "100%" }}>
        <Story />
      </Box>
    ),
  ],
};
