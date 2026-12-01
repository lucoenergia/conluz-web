import type { Meta, StoryObj } from "@storybook/react-vite";
import { TORRENT_ASSOCIATION_SUPPLY, TORRENT_HOME_SUPPLY } from "../../design-system/fixtures/supplies";
import { DeleteSupplyConfirmationModal } from "./DeleteSupplyConfirmationModal";

const meta = {
  title: "Dialogs/DeleteSupplyConfirmationModal",
  component: DeleteSupplyConfirmationModal,
  args: {
    isOpen: true,
    code: TORRENT_HOME_SUPPLY.code,
    name: TORRENT_HOME_SUPPLY.name ?? undefined,
    ownerName: "Lucía Martínez Soler",
    onCancel: () => {},
    onConfirm: () => {},
  },
} satisfies Meta<typeof DeleteSupplyConfirmationModal>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Open: Story = { tags: ["design-sync"] };

export const WithoutNameOrOwner: Story = {
  tags: ["design-sync"],
  args: { code: TORRENT_ASSOCIATION_SUPPLY.code, name: undefined, ownerName: undefined },
};

export const Deleting: Story = { tags: ["design-sync"], args: { isDeleting: true } };
