import type { Meta, StoryObj } from "@storybook/react-vite";
import { Box } from "@mui/material";
import { CapabilityLoadError } from "./CapabilityLoadError";

const meta = {
  title: "Feedback/CapabilityLoadError",
  component: CapabilityLoadError,
  args: { onRetry: () => {} },
} satisfies Meta<typeof CapabilityLoadError>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  tags: ["design-sync"],
  decorators: [
    (Story) => (
      <Box sx={{ maxWidth: 720 }}>
        <Story />
      </Box>
    ),
  ],
};

export const Narrow: Story = {
  tags: ["design-sync"],
  decorators: [
    (Story) => (
      <Box sx={{ maxWidth: 390 }}>
        <Story />
      </Box>
    ),
  ],
};
