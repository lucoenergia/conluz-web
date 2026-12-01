import type { Meta, StoryObj } from "@storybook/react-vite";
import { Box, Paper, Typography } from "@mui/material";
import { sxStyles } from "../../theme/sx";
import { SectionHeading } from "./SectionHeading";

const meta = {
  title: "Layout/SectionHeading",
  component: SectionHeading,
  decorators: [
    (Story) => (
      <Box sx={{ maxWidth: 640 }}>
        <Story />
      </Box>
    ),
  ],
} satisfies Meta<typeof SectionHeading>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  tags: ["design-sync"],
  args: {
    title: "Fichero para la distribuidora",
    description: "El TXT con los coeficientes que la distribuidora necesita para aplicar el reparto.",
  },
};

export const InAPanel: Story = {
  tags: ["design-sync"],
  args: {
    title: "Histórico de coeficientes",
    description:
      "Qué parte de la producción se ha asignado a este punto de suministro y desde cuándo, en cada planta en la que participa.",
  },
  render: (args) => (
    <Paper elevation={0} sx={sxStyles.softPanel}>
      <SectionHeading {...args} />
      <Typography variant="body2" color="text.secondary">
        Planta Polideportivo · 2,4500 % desde el 1 ene 2026
      </Typography>
    </Paper>
  ),
};

/** A section the page jumps to: the title carries `headingId` and takes focus after the jump. */
export const AsJumpTarget: Story = {
  tags: ["design-sync"],
  args: {
    title: "Acuerdos de reparto",
    description: "Cómo se reparte la energía de esta planta entre los puntos de suministro.",
    headingId: "plant-agreements-heading",
  },
  render: (args) => (
    <Paper elevation={0} sx={sxStyles.softPanel}>
      <SectionHeading {...args} />
    </Paper>
  ),
};
