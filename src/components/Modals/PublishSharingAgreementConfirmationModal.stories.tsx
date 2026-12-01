import type { Meta, StoryObj } from "@storybook/react-vite";
import { PublishSharingAgreementConfirmationModal } from "./PublishSharingAgreementConfirmationModal";

const meta = {
  title: "Dialogs/PublishSharingAgreementConfirmationModal",
  component: PublishSharingAgreementConfirmationModal,
} satisfies Meta<typeof PublishSharingAgreementConfirmationModal>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Open: Story = {
  tags: ["design-sync"],
  args: {
    isOpen: true,
    agreementName: "Reparto 2026 · Planta Polideportivo",
    fileSumLabel: "100,0000 %",
    coefficientCount: 38,
    onCancel: () => {},
    onConfirm: () => {},
  },
};
