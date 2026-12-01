import type { Meta, StoryObj } from "@storybook/react-vite";
import { APPLIED_MURTA_COEFFICIENT, APPLIED_PLAZA_COEFFICIENT } from "../../design-system/fixtures/coefficients";
import { DeactivateOrReopenCoefficientConfirmationModal } from "./DeactivateOrReopenCoefficientConfirmationModal";

const meta = {
  title: "Dialogs/DeactivateOrReopenCoefficientConfirmationModal",
  component: DeactivateOrReopenCoefficientConfirmationModal,
  args: {
    isOpen: true,
    action: "deactivate",
    coefficients: [APPLIED_MURTA_COEFFICIENT],
    isPending: false,
    errorMessages: null,
    onCancel: () => {},
    onConfirm: () => {},
  },
} satisfies Meta<typeof DeactivateOrReopenCoefficientConfirmationModal>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Deactivate: Story = { tags: ["design-sync"] };

export const ReopenBatch: Story = {
  tags: ["design-sync"],
  args: { action: "reopen", coefficients: [APPLIED_MURTA_COEFFICIENT, APPLIED_PLAZA_COEFFICIENT] },
};
