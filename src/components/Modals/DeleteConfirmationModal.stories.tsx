import type { Meta, StoryObj } from "@storybook/react-vite";
import { DeleteConfirmationModal } from "./DeleteConfirmationModal";

const meta = {
  title: "Dialogs/DeleteConfirmationModal",
  component: DeleteConfirmationModal,
} satisfies Meta<typeof DeleteConfirmationModal>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Open: Story = {
  tags: ["design-sync"],
  args: { isOpen: true, name: "Planta Polideportivo", onCancel: () => {}, onDelete: () => {} },
};
