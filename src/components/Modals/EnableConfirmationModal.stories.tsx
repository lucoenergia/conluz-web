import type { Meta, StoryObj } from "@storybook/react-vite";
import { TORRENT_HOME_SUPPLY } from "../../design-system/fixtures/supplies";
import { EnableConfirmationModal } from "./EnableConfirmationModal";

const meta = {
  title: "Dialogs/EnableConfirmationModal",
  component: EnableConfirmationModal,
} satisfies Meta<typeof EnableConfirmationModal>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Open: Story = {
  tags: ["design-sync"],
  args: { isOpen: true, code: TORRENT_HOME_SUPPLY.code, onCancel: () => {}, onEnable: () => {} },
};
