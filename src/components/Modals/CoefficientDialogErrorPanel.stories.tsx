import type { Meta, StoryObj } from "@storybook/react-vite";
import { Box } from "@mui/material";
import { MURTA_FLAT_SUPPLY } from "../../design-system/fixtures/coefficients";
import { CoefficientDialogErrorPanel } from "./coefficientLifecycleDialogHelpers";

const meta = {
  title: "Dialogs/CoefficientDialogErrorPanel",
  component: CoefficientDialogErrorPanel,
  decorators: [
    (Story) => (
      <Box sx={{ maxWidth: 480 }}>
        <Story />
      </Box>
    ),
  ],
} satisfies Meta<typeof CoefficientDialogErrorPanel>;

export default meta;
type Story = StoryObj<typeof meta>;

export const WithMessages: Story = {
  tags: ["design-sync"],
  args: {
    errorMessages: [
      "La fecha de aplicación no puede ser anterior a la fecha de puesta en vigor del acuerdo (01/02/2026).",
      `El suministro ${MURTA_FLAT_SUPPLY.code} ya tiene un coeficiente aplicado en esa fecha.`,
    ],
  },
};

export const GenericFailure: Story = { tags: ["design-sync"], args: { errorMessages: [] } };
