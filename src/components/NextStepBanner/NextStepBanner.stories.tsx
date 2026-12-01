import type { Meta, StoryObj } from "@storybook/react-vite";
import { Box, Button } from "@mui/material";
import { colors } from "../../theme/tokens";
import { NextStepBanner } from "./NextStepBanner";

// White on the brand card, as the plant detail and the agreement's next step have it.
const WhiteAction = ({ children }: { children: string }) => (
  <Button
    variant="contained"
    disableElevation
    sx={{
      alignSelf: "flex-start",
      minHeight: 44,
      bgcolor: colors.background.paper,
      color: colors.brand.dark,
      "&:hover": { bgcolor: colors.brand.onSoft },
    }}
  >
    {children}
  </Button>
);

const meta = {
  title: "Layout/NextStepBanner",
  component: NextStepBanner,
  decorators: [
    (Story) => (
      <Box sx={{ maxWidth: 960 }}>
        <Story />
      </Box>
    ),
  ],
} satisfies Meta<typeof NextStepBanner>;

export default meta;
type Story = StoryObj<typeof meta>;

export const ConfigureIntegration: Story = {
  tags: ["design-sync"],
  args: {
    headline: "Configura la integración con Huawei para recibir la producción de esta planta.",
    children: <WhiteAction>Configurar integración</WhiteAction>,
  },
};

export const ActivateIntegration: Story = {
  tags: ["design-sync"],
  args: {
    headline: "Activa la integración con Huawei para que la producción de esta planta empiece a sincronizarse.",
    children: <WhiteAction>Activar integración</WhiteAction>,
  },
};

export const Closed: Story = {
  tags: ["design-sync"],
  args: {
    isClosed: true,
    headline: "Este acuerdo ya no está en vigor. Puedes consultarlo y corregir fechas de aplicación.",
  },
};
