import type { Meta, StoryObj } from "@storybook/react-vite";
import { Box } from "@mui/material";
import { PlatformKpiCard } from "./PlatformKpiCard";

const meta = {
  title: "Data display/PlatformKpiCard",
  component: PlatformKpiCard,
  args: { label: "Comunidades", value: 12, sublabel: "10 con usuarios · 2 sin usuarios" },
} satisfies Meta<typeof PlatformKpiCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Single: Story = {
  tags: ["design-sync"],
  decorators: [
    (Story) => (
      <Box sx={{ width: 240 }}>
        <Story />
      </Box>
    ),
  ],
};

/** The platform dashboard on narrow screens: two columns. */
export const DashboardGrid: Story = {
  tags: ["design-sync"],
  render: (args) => (
    <Box sx={{ display: "grid", gap: 3, gridTemplateColumns: "repeat(2, minmax(0, 1fr))", width: 520 }}>
      <PlatformKpiCard {...args} />
      <PlatformKpiCard label="Usuarios" value="326" sublabel="personas distintas" />
      <PlatformKpiCard label="Comunidades sin administrador" value={1} sublabel="requieren atención" />
      <PlatformKpiCard label="Deshabilitadas" value={0} sublabel="ninguna fuera de servicio" />
    </Box>
  ),
};

export const ThreeCards: Story = {
  tags: ["design-sync"],
  args: { value: 4, sublabel: "todas con usuarios" },
  render: (args) => (
    <Box sx={{ display: "grid", gap: 3, gridTemplateColumns: "repeat(3, minmax(0, 1fr))", width: 600 }}>
      <PlatformKpiCard {...args} />
      <PlatformKpiCard label="Comunidades sin administrador" value={0} sublabel="ninguna pendiente" />
      <PlatformKpiCard label="Deshabilitadas" value={1} sublabel="Renovables de Xàtiva" />
    </Box>
  ),
};
