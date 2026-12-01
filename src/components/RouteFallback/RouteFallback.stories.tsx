import type { Meta, StoryObj } from "@storybook/react-vite";
import { Box } from "@mui/material";
import { RouteFallback } from "./RouteFallback";

const meta = {
  title: "Feedback/RouteFallback",
  component: RouteFallback,
} satisfies Meta<typeof RouteFallback>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  tags: ["design-sync"],
  decorators: [
    (Story) => (
      <Box sx={{ width: 640, minHeight: 200 }}>
        <Story />
      </Box>
    ),
  ],
};
