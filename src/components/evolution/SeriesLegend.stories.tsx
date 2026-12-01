import type { Meta, StoryObj } from "@storybook/react-vite";
import { ENERGY_COLORS, SAVINGS_COLOR } from "../EnergyFigures/energyColors";
import { SeriesLegend } from "./SeriesLegend";

const meta = {
  title: "Energy figures/SeriesLegend",
  component: SeriesLegend,
} satisfies Meta<typeof SeriesLegend>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Consumption: Story = {
  tags: ["design-sync"],
  args: {
    items: [
      { label: "De la comunidad", companion: "autoconsumo", swatch: { bgcolor: ENERGY_COLORS.community } },
      { label: "De la red", swatch: { bgcolor: ENERGY_COLORS.grid } },
    ],
  },
};

export const Savings: Story = { tags: ["design-sync"], args: { items: [{ label: "Ahorro estimado", swatch: { bgcolor: SAVINGS_COLOR } }] } };
