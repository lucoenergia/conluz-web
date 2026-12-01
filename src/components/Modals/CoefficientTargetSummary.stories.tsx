import type { Meta, StoryObj } from "@storybook/react-vite";
import { Box } from "@mui/material";
import { PENDING_COEFFICIENTS } from "../../design-system/fixtures/coefficients";
import { CoefficientTargetSummary } from "./coefficientLifecycleDialogHelpers";

const meta = {
  title: "Dialogs/CoefficientTargetSummary",
  component: CoefficientTargetSummary,
  decorators: [
    (Story) => (
      <Box sx={{ maxWidth: 480 }}>
        <Story />
      </Box>
    ),
  ],
  args: { coefficients: PENDING_COEFFICIENTS, hiddenCount: 0 },
} satisfies Meta<typeof CoefficientTargetSummary>;

export default meta;
type Story = StoryObj<typeof meta>;

export const AllVisible: Story = { tags: ["design-sync"] };

export const SomeHiddenByFilter: Story = { tags: ["design-sync"], args: { hiddenCount: 2 } };
