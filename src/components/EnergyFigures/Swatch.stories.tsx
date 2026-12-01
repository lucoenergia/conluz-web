import type { ReactNode } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Box, Typography } from "@mui/material";
import { colors } from "../../theme/tokens";
import { ENERGY_COLORS, SAVINGS_COLOR } from "./energyColors";
import { Swatch } from "./Swatch";

/** A swatch beside the concept it stands for. */
const Row = ({ label, children }: { label: string; children: ReactNode }) => (
  <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
    {children}
    <Typography variant="body2">{label}</Typography>
  </Box>
);

const meta = {
  title: "Energy figures/Swatch",
  component: Swatch,
  decorators: [
    (Story) => (
      <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
        <Story />
      </Box>
    ),
  ],
  args: { bgcolor: ENERGY_COLORS.assigned },
} satisfies Meta<typeof Swatch>;

export default meta;
type Story = StoryObj<typeof meta>;

export const EnergyConcepts: Story = {
  tags: ["design-sync"],
  render: (args) => (
    <>
      <Row label="Energía que te tocó">
        <Swatch {...args} />
      </Row>
      <Row label="De la comunidad">
        <Swatch bgcolor={ENERGY_COLORS.community} />
      </Row>
      <Row label="De la red">
        <Swatch bgcolor={ENERGY_COLORS.grid} />
      </Row>
      <Row label="Se fue a la red">
        <Swatch bgcolor={ENERGY_COLORS.exported} />
      </Row>
      <Row label="Ahorro estimado">
        <Swatch bgcolor={SAVINGS_COLOR} />
      </Row>
    </>
  ),
};

export const LineAndGap: Story = {
  tags: ["design-sync"],
  args: { bgcolor: colors.brand.main, line: true },
  render: (args) => (
    <>
      <Row label="Ahora (una línea)">
        <Swatch {...args} />
      </Row>
      <Row label="Sin datos (con borde)">
        <Swatch bgcolor={colors.background.surface} border={`1px solid ${colors.border.light}`} />
      </Row>
    </>
  ),
};
