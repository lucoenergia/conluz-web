import type { Meta, StoryObj } from "@storybook/react-vite";
import { Box } from "@mui/material";
import { LoadingStat } from "./LoadingStat";
import { Stat } from "./Stat";

const meta = {
  title: "Data display/LoadingStat",
  component: LoadingStat,
} satisfies Meta<typeof LoadingStat>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Normal: Story = {
  tags: ["design-sync"],
  decorators: [
    (Story) => (
      <Box sx={{ width: 200 }}>
        <Story />
      </Box>
    ),
  ],
  args: { label: "Potencia nominal" },
};

export const Big: Story = {
  tags: ["design-sync"],
  decorators: [
    (Story) => (
      <Box sx={{ width: 240 }}>
        <Story />
      </Box>
    ),
  ],
  args: { label: "Energía producida hoy", variant: "big" },
};

export const LoadingVsLoaded: Story = {
  tags: ["design-sync"],
  args: { label: "Consumo", variant: "big" },
  render: (args) => (
    <Box sx={{ display: "grid", gridTemplateColumns: "repeat(2, 200px)", gap: 4 }}>
      <LoadingStat {...args} />
      <Stat label="Consumo" value="312,5 kWh" variant="big" />
    </Box>
  ),
};
