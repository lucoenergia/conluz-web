import type { Meta, StoryObj } from "@storybook/react-vite";
import { TORRENT_HOME_SUPPLY } from "../../design-system/fixtures/supplies";
import { DisableConfirmationModal } from "./DisableConfirmationModal";

const meta = {
  title: "Dialogs/DisableConfirmationModal",
  component: DisableConfirmationModal,
} satisfies Meta<typeof DisableConfirmationModal>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Open: Story = {
  tags: ["design-sync"],
  args: { isOpen: true, code: TORRENT_HOME_SUPPLY.code, onCancel: () => {}, onDisable: () => {} },
};
