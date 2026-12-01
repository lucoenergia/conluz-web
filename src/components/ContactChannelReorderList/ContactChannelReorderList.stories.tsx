import type { Meta, StoryObj } from "@storybook/react-vite";
import { Box } from "@mui/material";
import {
  SOL_SIERRA_OFFICE_CHANNEL,
  SOL_SIERRA_PREMISES_CHANNEL,
  SOL_SIERRA_TREASURY_CHANNEL,
} from "../../design-system/fixtures/contactChannels";
import { ContactChannelReorderList } from "./ContactChannelReorderList";

const meta = {
  title: "Forms/ContactChannelReorderList",
  component: ContactChannelReorderList,
  decorators: [
    (Story) => (
      <Box sx={{ maxWidth: 560 }}>
        <Story />
      </Box>
    ),
  ],
  args: {
    channels: [SOL_SIERRA_TREASURY_CHANNEL, SOL_SIERRA_OFFICE_CHANNEL, SOL_SIERRA_PREMISES_CHANNEL],
    onSave: () => {},
    onCancel: () => {},
    onLostRightsClose: () => {},
  },
} satisfies Meta<typeof ContactChannelReorderList>;

export default meta;
type Story = StoryObj<typeof meta>;

export const OrderMode: Story = { tags: ["design-sync"] };

export const SavingOrder: Story = { tags: ["design-sync"], args: { status: "saving" } };

export const OrderNotSaved: Story = { tags: ["design-sync"], args: { status: "failed" } };
