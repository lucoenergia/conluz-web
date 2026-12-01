import type { Meta, StoryObj } from "@storybook/react-vite";
import { Box } from "@mui/material";
import { Stat } from "./Stat";

const meta = {
  title: "Data display/Stat",
  component: Stat,
} satisfies Meta<typeof Stat>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Normal: Story = { tags: ["design-sync"], args: { label: "Potencia nominal", value: "45,6 kW" } };

export const Big: Story = { tags: ["design-sync"], args: { label: "Energía producida hoy", value: "182,4 kWh", variant: "big" } };

export const InARow: Story = {
  tags: ["design-sync"],
  args: { label: "Puntos de suministro", value: "128" },
  render: (args) => (
    <Box sx={{ display: "flex", gap: 4 }}>
      <Stat {...args} />
      <Stat label="Plantas" value="3" />
      <Stat label="Autoconsumo" value="62 %" />
    </Box>
  ),
};
