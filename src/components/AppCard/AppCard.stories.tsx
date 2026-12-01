import type { Decorator, Meta, StoryObj } from "@storybook/react-vite";
import { Box, Chip, Typography } from "@mui/material";
import { Icons } from "../../design-system/primitives";
import { Stat } from "../Stat/Stat";
import { AppCard } from "./AppCard";

/** One card, at a dashboard column's width. */
const column: Decorator = (Story) => (
  <Box sx={{ maxWidth: 420 }}>
    <Story />
  </Box>
);

const meta = {
  title: "Layout/AppCard",
  component: AppCard,
  args: {
    children: (
      <Box sx={{ p: 2.5, display: "grid", gap: 1.5 }}>
        <Typography variant="h6" sx={{ fontWeight: 700 }}>
          Planta Polideportivo
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Avenida del Mediterráneo 88, 46900 Torrent, Valencia
        </Typography>
        <Box sx={{ display: "flex", gap: 4 }}>
          <Stat label="Potencia nominal" value="45,6 kW" />
          <Stat label="Suministros" value="28" />
        </Box>
      </Box>
    ),
  },
} satisfies Meta<typeof AppCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Plain: Story = { tags: ["design-sync"], decorators: [column] };

export const WithHeader: Story = {
  tags: ["design-sync"],
  decorators: [column],
  args: {
    header: (
      <>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          <Icons.SolarPower />
          <Typography sx={{ fontWeight: 700 }}>Producción de hoy</Typography>
        </Box>
        <Chip label="En directo" size="small" sx={{ bgcolor: "white", color: "primary.main", fontWeight: 600 }} />
      </>
    ),
    children: (
      <Box sx={{ p: 2.5, display: "flex", gap: 4 }}>
        <Stat label="Energía producida" value="182,4 kWh" variant="big" />
        <Stat label="Autoconsumo" value="62 %" variant="big" />
      </Box>
    ),
  },
};

export const SideBySide: Story = {
  tags: ["design-sync"],
  render: () => (
    <Box sx={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 3, maxWidth: 760 }}>
      <AppCard>
        <Box sx={{ p: 2.5 }}>
          <Stat label="Puntos de suministro" value="128" variant="big" />
        </Box>
      </AppCard>
      <AppCard>
        <Box sx={{ p: 2.5 }}>
          <Stat label="Plantas" value="3" variant="big" />
        </Box>
      </AppCard>
    </Box>
  ),
};
