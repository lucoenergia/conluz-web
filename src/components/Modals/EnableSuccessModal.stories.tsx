import type { Meta, StoryObj } from "@storybook/react-vite";
import { TORRENT_HOME_SUPPLY } from "../../design-system/fixtures/supplies";
import { EnableSuccessModal } from "./EnableSuccessModal";

const meta = {
  title: "Dialogs/EnableSuccessModal",
  component: EnableSuccessModal,
} satisfies Meta<typeof EnableSuccessModal>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Open: Story = {
  tags: ["design-sync"],
  args: { isOpen: true, code: TORRENT_HOME_SUPPLY.code, onClose: () => {} },
};
