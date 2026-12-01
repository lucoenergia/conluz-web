import type { Meta, StoryObj } from "@storybook/react-vite";
import { Box } from "@mui/material";
import { Notice } from "./Notice";

const meta = {
  title: "Feedback/Notice",
  component: Notice,
  decorators: [
    (Story) => (
      <Box sx={{ maxWidth: 560 }}>
        <Story />
      </Box>
    ),
  ],
} satisfies Meta<typeof Notice>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Guidance: Story = {
  tags: ["design-sync"],
  args: { severity: "info", children: "Registrarle no le envía nada. Quedará pendiente hasta que le invites desde la lista." },
};

export const ActionResult: Story = {
  tags: ["design-sync"],
  args: {
    severity: "success",
    children: "Si tus datos son correctos, te hemos enviado un email con un enlace para restablecer tu contraseña.",
  },
};

export const Caution: Story = {
  tags: ["design-sync"],
  args: {
    severity: "warning",
    children: (
      <>
        Subir un fichero nuevo <strong>sustituye por completo</strong> el conjunto de coeficientes.
      </>
    ),
  },
};
