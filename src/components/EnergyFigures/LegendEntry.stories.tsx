import type { Meta, StoryObj } from "@storybook/react-vite";
import { Box } from "@mui/material";
import { colors } from "../../theme/tokens";
import { ENERGY_COLORS } from "./energyColors";
import { LegendEntry } from "./LegendEntry";
import { Swatch } from "./Swatch";

const meta = {
  title: "Energy figures/LegendEntry",
  component: LegendEntry,
  // Entries are list items: they sit in the legend's list.
  decorators: [
    (Story) => (
      <Box component="ul" aria-label="Leyenda" sx={{ listStyle: "none", p: 0, m: 0, display: "flex", flexWrap: "wrap", columnGap: 2, rowGap: 0.5 }}>
        <Story />
      </Box>
    ),
  ],
  args: { swatch: <Swatch bgcolor={ENERGY_COLORS.assigned} />, label: "Potencia del inversor (kW)" },
} satisfies Meta<typeof LegendEntry>;

export default meta;
type Story = StoryObj<typeof meta>;

export const InverterToday: Story = {
  tags: ["design-sync"],
  render: (args) => (
    <>
      <LegendEntry {...args} />
      <LegendEntry swatch={<Swatch bgcolor={colors.brand.main} line />} label="Ahora" />
      <LegendEntry swatch={<Swatch bgcolor={colors.background.surface} border={`1px solid ${colors.border.light}`} />} label="Sin datos" />
    </>
  ),
};

export const MemberToday: Story = {
  tags: ["design-sync"],
  args: { label: "Energía que te tocó (kW)" },
  render: (args) => (
    <>
      <LegendEntry {...args} />
      <LegendEntry swatch={<Swatch bgcolor={colors.brand.main} line />} label="Ahora" />
    </>
  ),
};
