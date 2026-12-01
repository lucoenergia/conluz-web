import type { Meta, StoryObj } from "@storybook/react-vite";
import { CLOSING_MURTA_COEFFICIENT } from "../../design-system/fixtures/coefficients";
import { CloseCoefficientConfirmationModal } from "./CloseCoefficientConfirmationModal";

const meta = {
  title: "Dialogs/CloseCoefficientConfirmationModal",
  component: CloseCoefficientConfirmationModal,
  args: {
    isOpen: true,
    coefficients: [CLOSING_MURTA_COEFFICIENT],
    isPending: false,
    errorMessages: null,
    onCancel: () => {},
    onConfirm: () => {},
  },
} satisfies Meta<typeof CloseCoefficientConfirmationModal>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Open: Story = { tags: ["design-sync"] };

export const WithError: Story = {
  tags: ["design-sync"],
  args: { errorMessages: ["La fecha de cierre debe ser posterior a la fecha de aplicación (01/03/2025)."] },
};
