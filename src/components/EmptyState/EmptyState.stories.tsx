import type { Meta, StoryObj } from "@storybook/react-vite";
import { Box } from "@mui/material";
import { Icons } from "../../design-system/primitives";
import { EmptyState } from "./EmptyState";

const meta = {
  title: "Feedback/EmptyState",
  component: EmptyState,
  decorators: [
    (Story) => (
      <Box sx={{ maxWidth: 640 }}>
        <Story />
      </Box>
    ),
  ],
} satisfies Meta<typeof EmptyState>;

export default meta;
type Story = StoryObj<typeof meta>;

export const WithAction: Story = {
  tags: ["design-sync"],
  args: {
    icon: Icons.SolarPower,
    title: "No se encontraron plantas",
    subtitle: "Comienza agregando tu primera planta de producción",
    actionButton: { label: "Nueva planta", onClick: () => {}, startIcon: <Icons.Add /> },
  },
};

export const NoResults: Story = {
  tags: ["design-sync"],
  args: { icon: Icons.SearchOff, title: "No se encontraron puntos de suministro", subtitle: 'No hay resultados para "Panadería"' },
};

export const ReadOnly: Story = {
  tags: ["design-sync"],
  args: {
    icon: Icons.ElectricMeter,
    title: "No hay puntos de suministro",
    subtitle: "Todavía no hay ningún punto de suministro en esta comunidad.",
    iconSize: 48,
  },
};
