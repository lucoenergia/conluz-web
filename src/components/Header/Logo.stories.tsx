import type { Meta, StoryObj } from "@storybook/react-vite";
import { Paper } from "@mui/material";
import { Logo } from "./Logo";

const meta = {
  title: "Navigation/Logo",
  component: Logo,
} satisfies Meta<typeof Logo>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { tags: ["design-sync"] };

export const InAppBar: Story = {
  tags: ["design-sync"],
  args: { responsive: true },
  render: (args) => (
    <Paper
      elevation={0}
      sx={{ display: "flex", alignItems: "center", gap: 2, px: 3, py: 1.5, borderBottom: 1, borderColor: "divider", maxWidth: 640 }}
    >
      <Logo {...args} />
    </Paper>
  ),
};
