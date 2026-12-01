import type { Meta, StoryObj } from "@storybook/react-vite";
import { Box } from "@mui/material";
import { LIFECYCLE_VIEWS } from "../../design-system/fixtures/sharingAgreements";
import { SharingAgreementNextStepBanner } from "./SharingAgreementNextStepBanner";

const noop = () => {};

const meta = {
  title: "Sharing agreements/SharingAgreementNextStepBanner",
  component: SharingAgreementNextStepBanner,
  decorators: [
    (Story) => (
      <Box sx={{ maxWidth: 960 }}>
        <Story />
      </Box>
    ),
  ],
  args: {
    view: LIFECYCLE_VIEWS.defineEmpty,
    handlers: { EDIT_COEFFICIENTS: noop, IMPORT_FILE: noop, PUBLISH: noop, DOWNLOAD_FILE: noop, RECORD_DATES: noop },
  },
} satisfies Meta<typeof SharingAgreementNextStepBanner>;

export default meta;
type Story = StoryObj<typeof meta>;

export const DefineEmpty: Story = { tags: ["design-sync"] };

export const DefineIncomplete: Story = { tags: ["design-sync"], args: { view: LIFECYCLE_VIEWS.defineIncomplete } };

export const GenerateAndPublish: Story = { tags: ["design-sync"], args: { view: LIFECYCLE_VIEWS.generateAndSend } };

export const GenerateBlockedNoCau: Story = { tags: ["design-sync"], args: { view: LIFECYCLE_VIEWS.generateNoCau } };

export const RecordDates: Story = {
  tags: ["design-sync"],
  args: { view: LIFECYCLE_VIEWS.recordDates, revert: { label: "Volver a borrador", onClick: noop } },
};

export const SupersededClosed: Story = { tags: ["design-sync"], args: { view: LIFECYCLE_VIEWS.closed, isClosed: true } };
