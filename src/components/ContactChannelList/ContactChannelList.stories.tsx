import type { Meta, StoryObj } from "@storybook/react-vite";
import { Box } from "@mui/material";
import {
  INCIDENTS_PHONE_CHANNEL,
  SOCIAL_PREMISES_ADDRESS_CHANNEL,
  SOL_COMUN_CHANNELS,
  SOL_SIERRA_CHANNELS,
} from "../../design-system/fixtures/contactChannels";
import { ContactChannelList } from "./ContactChannelList";

const meta = {
  title: "Data display/ContactChannelList",
  component: ContactChannelList,
  decorators: [
    (Story) => (
      <Box sx={{ maxWidth: 440 }}>
        <Story />
      </Box>
    ),
  ],
} satisfies Meta<typeof ContactChannelList>;

export default meta;
type Story = StoryObj<typeof meta>;

export const MixedChannels: Story = { tags: ["design-sync"], args: { channels: SOL_COMUN_CHANNELS } };

export const PhoneWithScheduleAndNotes: Story = { tags: ["design-sync"], args: { channels: [INCIDENTS_PHONE_CHANNEL] } };

export const AddressOnly: Story = { tags: ["design-sync"], args: { channels: [SOCIAL_PREMISES_ADDRESS_CHANNEL] } };

export const WithEditActions: Story = { tags: ["design-sync"], args: { channels: SOL_SIERRA_CHANNELS, onEdit: () => {} } };

export const JustSaved: Story = {
  tags: ["design-sync"],
  args: { channels: SOL_SIERRA_CHANNELS, onEdit: () => {}, highlightIndex: 1 },
};
