import type { Meta, StoryObj } from "@storybook/react-vite";
import { Box } from "@mui/material";
import { NeutralNotice } from "./NeutralNotice";

const meta = {
  title: "Feedback/NeutralNotice",
  component: NeutralNotice,
  decorators: [
    (Story) => (
      <Box sx={{ maxWidth: 560 }}>
        <Story />
      </Box>
    ),
  ],
} satisfies Meta<typeof NeutralNotice>;

export default meta;
type Story = StoryObj<typeof meta>;

export const WithTitle: Story = {
  tags: ["design-sync"],
  args: {
    title: "Todavía no hay datos de tu energía",
    children:
      "Aparecerán cuando la distribuidora publique el primer mes en que se te haya asignado energía de la comunidad. Los datos de cada mes se publican hacia el día 10 del mes siguiente.",
  },
};

export const Plain: Story = {
  tags: ["design-sync"],
  args: { children: "Faltan datos de parte de este periodo: las cifras suman solo los datos disponibles." },
};

export const PlantSupply: Story = {
  tags: ["design-sync"],
  args: {
    children:
      "Cubierta del polideportivo es el punto de suministro de la planta Polideportivo Municipal: «se fue a la red» siempre es 0 kWh.",
  },
};
