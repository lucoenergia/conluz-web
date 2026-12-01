import type { Meta, StoryObj } from "@storybook/react-vite";
import { RevertSharingAgreementToDraftConfirmationModal } from "./RevertSharingAgreementToDraftConfirmationModal";

const meta = {
  title: "Dialogs/RevertSharingAgreementToDraftConfirmationModal",
  component: RevertSharingAgreementToDraftConfirmationModal,
} satisfies Meta<typeof RevertSharingAgreementToDraftConfirmationModal>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Open: Story = {
  tags: ["design-sync"],
  args: { isOpen: true, agreementName: "Reparto 2026 · Planta Polideportivo", onCancel: () => {}, onConfirm: () => {} },
};
