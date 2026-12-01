import type { Meta, StoryObj } from "@storybook/react-vite";
import { DeleteSharingAgreementConfirmationModal } from "./DeleteSharingAgreementConfirmationModal";

const meta = {
  title: "Dialogs/DeleteSharingAgreementConfirmationModal",
  component: DeleteSharingAgreementConfirmationModal,
} satisfies Meta<typeof DeleteSharingAgreementConfirmationModal>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Open: Story = {
  tags: ["design-sync"],
  args: { isOpen: true, agreementName: "Reparto 2026 · Planta Polideportivo", onCancel: () => {}, onConfirm: () => {} },
};
