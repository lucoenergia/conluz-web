import type { Meta, StoryObj } from "@storybook/react-vite";
import { Box } from "@mui/material";
import {
  APPLICATION_KEEP_PREVIOUS,
  APPLICATION_NEW_SUPPLY_PENDING,
  APPLICATION_NONE_APPLIED,
} from "../../design-system/fixtures/sharingAgreements";
import { SharingAgreementApplicationPanel } from "./SharingAgreementApplicationPanel";

const meta = {
  title: "Sharing agreements/SharingAgreementApplicationPanel",
  component: SharingAgreementApplicationPanel,
  decorators: [
    (Story) => (
      <Box sx={{ maxWidth: 720 }}>
        <Story />
      </Box>
    ),
  ],
} satisfies Meta<typeof SharingAgreementApplicationPanel>;

export default meta;
type Story = StoryObj<typeof meta>;

export const WithNewSupplyPending: Story = { tags: ["design-sync"], args: { coefficients: APPLICATION_NEW_SUPPLY_PENDING } };

export const PendingKeepPreviousCoefficient: Story = { tags: ["design-sync"], args: { coefficients: APPLICATION_KEEP_PREVIOUS } };

export const NoneApplied: Story = { tags: ["design-sync"], args: { coefficients: APPLICATION_NONE_APPLIED } };

export const WithSetDatesAction: Story = {
  tags: ["design-sync"],
  args: { coefficients: APPLICATION_NONE_APPLIED, onSetDatesRequest: () => {} },
};
