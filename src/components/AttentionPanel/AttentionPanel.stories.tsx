import type { Meta, StoryObj } from "@storybook/react-vite";
import { Box } from "@mui/material";
import { Icons } from "../../design-system/primitives";
import { AttentionPanel } from "./AttentionPanel";

const meta = {
  title: "Feedback/AttentionPanel",
  component: AttentionPanel,
  decorators: [
    (Story) => (
      <Box sx={{ maxWidth: 640 }}>
        <Story />
      </Box>
    ),
  ],
} satisfies Meta<typeof AttentionPanel>;

export default meta;
type Story = StoryObj<typeof meta>;

export const ThreeSignals: Story = {
  tags: ["design-sync"],
  args: {
    items: [
      { key: "without-admin", icon: <Icons.PersonOffRounded fontSize="small" />, label: "2 comunidades sin administrador", to: "/communities" },
      { key: "without-users", icon: <Icons.GroupOffRounded fontSize="small" />, label: "1 comunidad sin usuarios", to: "/communities" },
      { key: "disabled", icon: <Icons.DomainDisabledRounded fontSize="small" />, label: "3 comunidades desactivadas", to: "/communities" },
    ],
  },
};

export const OneSignal: Story = {
  tags: ["design-sync"],
  args: {
    items: [
      { key: "without-admin", icon: <Icons.PersonOffRounded fontSize="small" />, label: "1 comunidad sin administrador", to: "/communities" },
    ],
  },
};
