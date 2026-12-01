import type { Meta, StoryObj } from "@storybook/react-vite";
import { Box } from "@mui/material";
import { colors, radii } from "../../theme/tokens";
import { SharingAgreementStatusChip } from "./SharingAgreementStatusChip";

const meta = {
  title: "Sharing agreements/SharingAgreementStatusChip",
  component: SharingAgreementStatusChip,
} satisfies Meta<typeof SharingAgreementStatusChip>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Draft: Story = { tags: ["design-sync"], args: { status: "DRAFT" } };

export const Published: Story = { tags: ["design-sync"], args: { status: "PUBLISHED" } };

export const Superseded: Story = { tags: ["design-sync"], args: { status: "SUPERSEDED" } };

export const OnDark: Story = {
  tags: ["design-sync"],
  args: { status: "DRAFT", tone: "onDark" },
  render: (args) => (
    <Box sx={{ bgcolor: colors.brand.main, borderRadius: radii.large, p: 2.5, display: "flex", gap: 1.5, flexWrap: "wrap", alignItems: "center" }}>
      <SharingAgreementStatusChip {...args} />
      <SharingAgreementStatusChip {...args} status="PUBLISHED" />
      <SharingAgreementStatusChip {...args} status="SUPERSEDED" />
    </Box>
  ),
};
