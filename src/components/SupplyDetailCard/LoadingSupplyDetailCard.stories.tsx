import type { Meta, StoryObj } from "@storybook/react-vite";
import { Box } from "@mui/material";
import { LoadingSupplyDetailCard } from "./LoadingSupplyDetailCard";

const meta = {
  title: "Supplies and plants/LoadingSupplyDetailCard",
  component: LoadingSupplyDetailCard,
} satisfies Meta<typeof LoadingSupplyDetailCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  tags: ["design-sync"],
  decorators: [
    (Story) => (
      <Box sx={{ width: 820 }}>
        <Story />
      </Box>
    ),
  ],
};
