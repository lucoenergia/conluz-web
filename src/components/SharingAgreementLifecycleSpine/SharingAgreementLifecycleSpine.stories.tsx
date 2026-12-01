import type { Decorator, Meta, StoryObj } from "@storybook/react-vite";
import { Box } from "@mui/material";
import { LIFECYCLE_VIEWS } from "../../design-system/fixtures/sharingAgreements";
import { colors, radii } from "../../theme/tokens";
import { SharingAgreementLifecycleSpine } from "./SharingAgreementLifecycleSpine";

// In the app the rail sits inside the next-step banner, whose fill is brand.main
// (secondary.main once the cycle is closed); the rail's tones are tuned for that ground.
const onBanner =
  (closed: boolean): Decorator =>
  (Story) => (
    <Box sx={{ maxWidth: 960, bgcolor: closed ? colors.secondary.main : colors.brand.main, borderRadius: radii.large, p: 3 }}>
      <Story />
    </Box>
  );

const meta = {
  title: "Sharing agreements/SharingAgreementLifecycleSpine",
  component: SharingAgreementLifecycleSpine,
} satisfies Meta<typeof SharingAgreementLifecycleSpine>;

export default meta;
type Story = StoryObj<typeof meta>;

export const DefineStep: Story = { tags: ["design-sync"], decorators: [onBanner(false)], args: { view: LIFECYCLE_VIEWS.defineIncomplete } };

export const GenerateSendPublishSpan: Story = { tags: ["design-sync"], decorators: [onBanner(false)], args: { view: LIFECYCLE_VIEWS.generateAndSend } };

export const RecordDatesStep: Story = { tags: ["design-sync"], decorators: [onBanner(false)], args: { view: LIFECYCLE_VIEWS.recordDates } };

export const AllDone: Story = { tags: ["design-sync"], decorators: [onBanner(false)], args: { view: LIFECYCLE_VIEWS.allDone } };

export const Closed: Story = { tags: ["design-sync"], decorators: [onBanner(true)], args: { view: LIFECYCLE_VIEWS.closed } };
