import type { Meta, StoryObj } from "@storybook/react-vite";
import { SOL_SIERRA_OFFICE_CHANNEL } from "../../design-system/fixtures/contactChannels";
import { toContactChannelDrafts, type ContactChannelDraft } from "../../utils/contactChannelRules";
import { ContactChannelEditor } from "./ContactChannelEditor";

const [OFFICE] = toContactChannelDrafts([SOL_SIERRA_OFFICE_CHANNEL]);

/** A new channel as the editor opens it. */
const BLANK: ContactChannelDraft = { type: "PHONE", label: "", value: "", schedule: "", notes: "" };

const meta = {
  title: "Dialogs/ContactChannelEditor",
  component: ContactChannelEditor,
  args: {
    open: true,
    mode: "edit",
    initialChannel: OFFICE,
    communityName: "Comunidad Energética Sol de la Sierra",
    onSave: () => {},
    onDelete: () => {},
    onClose: () => {},
    onLostRightsClose: () => {},
  },
} satisfies Meta<typeof ContactChannelEditor>;

export default meta;
type Story = StoryObj<typeof meta>;

export const EditChannel: Story = { tags: ["design-sync"], args: { otherChannelCount: 2 } };

export const NewChannel: Story = { tags: ["design-sync"], args: { mode: "add", initialChannel: BLANK } };

export const FieldErrors: Story = {
  tags: ["design-sync"],
  args: {
    mode: "add",
    initialChannel: { ...BLANK, value: "978 71" },
    fieldErrors: {
      label: "Escribe un nombre para el canal, por ejemplo «Oficina».",
      value: "Escribe al menos 6 cifras. Solo números, espacios y un + al principio.",
    },
  },
};

export const Saving: Story = { tags: ["design-sync"], args: { status: "saving" } };

export const ServerError: Story = { tags: ["design-sync"], args: { status: "serverError" } };

export const Offline: Story = { tags: ["design-sync"], args: { status: "offline" } };

export const LostRights: Story = { tags: ["design-sync"], args: { status: "lostRights" } };
