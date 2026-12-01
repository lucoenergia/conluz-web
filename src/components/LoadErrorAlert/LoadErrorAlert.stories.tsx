import type { Meta, StoryObj } from "@storybook/react-vite";
import { Box } from "@mui/material";
import { LoadErrorAlert } from "./LoadErrorAlert";

const meta = {
  title: "Feedback/LoadErrorAlert",
  component: LoadErrorAlert,
  args: { onRetry: () => {} },
} satisfies Meta<typeof LoadErrorAlert>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  tags: ["design-sync"],
  decorators: [
    (Story) => (
      <Box sx={{ maxWidth: 640 }}>
        <Story />
      </Box>
    ),
  ],
  args: { message: "No se pudieron cargar los puntos de suministro." },
};

export const LongMessage: Story = {
  tags: ["design-sync"],
  decorators: [
    (Story) => (
      <Box sx={{ maxWidth: 420 }}>
        <Story />
      </Box>
    ),
  ],
  args: {
    message:
      "No se pudo cargar el histórico de coeficientes de este punto de suministro. Comprueba tu conexión e inténtalo de nuevo.",
  },
};
