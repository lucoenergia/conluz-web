import type { Meta, StoryObj } from "@storybook/react-vite";
import { Box, Skeleton, Typography } from "@mui/material";
import { Icons } from "../../design-system/primitives";
import { colors } from "../../theme/tokens";
import { ENERGY_COLORS } from "../EnergyFigures/energyColors";
import { LegendEntry } from "../EnergyFigures/LegendEntry";
import { NeutralNotice } from "../EnergyFigures/NeutralNotice";
import { Swatch } from "../EnergyFigures/Swatch";
import { LoadingStat } from "../Stat/LoadingStat";
import { DetailSection } from "./DetailSection";

const meta = {
  title: "Supplies and plants/DetailSection",
  component: DetailSection,
  decorators: [
    (Story) => (
      <Box sx={{ width: "100%" }}>
        <Story />
      </Box>
    ),
  ],
  args: {
    title: "Hoy, según el inversor",
    description: "Datos del inversor. Pueden ser distintos de los de la distribuidora.",
    icon: Icons.WbSunny,
    children: null,
  },
} satisfies Meta<typeof DetailSection>;

export default meta;
type Story = StoryObj<typeof meta>;

export const InverterToday: Story = {
  tags: ["design-sync"],
  args: {
    children: (
      <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
        <Box role="group" aria-label="Hoy, hasta las 13:42" sx={{ display: "flex", flexDirection: "column", gap: 0.5 }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            <Swatch bgcolor={ENERGY_COLORS.assigned} />
            <Typography variant="body2" sx={{ color: colors.text.secondary }}>
              Hoy, hasta las 13:42
            </Typography>
          </Box>
          <Typography variant="h4" component="p" sx={{ color: colors.text.primary, fontWeight: 700 }}>
            48,6 kWh
          </Typography>
        </Box>
        <Box component="ul" aria-label="Leyenda" sx={{ display: "flex", flexWrap: "wrap", gap: 2, listStyle: "none", m: 0, p: 0 }}>
          <LegendEntry swatch={<Swatch bgcolor={ENERGY_COLORS.assigned} />} label="Potencia del inversor (kW)" />
          <LegendEntry swatch={<Swatch bgcolor={colors.brand.main} line />} label="Ahora" />
        </Box>
      </Box>
    ),
  },
};

export const NoDataToday: Story = {
  tags: ["design-sync"],
  args: {
    children: (
      <NeutralNotice title="Sin datos del inversor hoy">
        Cuando el inversor vuelva a enviar datos, la producción de hoy aparecerá aquí.
      </NeutralNotice>
    ),
  },
};

export const Loading: Story = {
  tags: ["design-sync"],
  args: {
    title: "Ahora",
    description: "Lo que te llega de la planta de la comunidad.",
    icon: Icons.BoltRounded,
    children: (
      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 4, alignItems: "flex-start" }}>
        <Skeleton variant="rounded" sx={{ width: "100%", maxWidth: 360, aspectRatio: "340 / 316", height: "auto" }} />
        <Box sx={{ display: "flex", flexDirection: "column", gap: 3 }}>
          <LoadingStat variant="big" label="Te llega ahora" />
          <LoadingStat variant="big" label="Energía que te tocó hoy" />
        </Box>
      </Box>
    ),
  },
};
