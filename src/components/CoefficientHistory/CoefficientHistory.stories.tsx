import type { Meta, StoryObj } from "@storybook/react-vite";
import { Box } from "@mui/material";
import { CURRENT_SPORTS_AGREEMENT_ID, SINGLE_PLANT_HISTORY, TWO_PLANT_HISTORY } from "../../design-system/fixtures/coefficientHistory";
import { CoefficientHistory } from "./CoefficientHistory";

const meta = {
  title: "Supplies and plants/CoefficientHistory",
  component: CoefficientHistory,
  decorators: [
    (Story) => (
      <Box sx={{ width: 420 }}>
        <Story />
      </Box>
    ),
  ],
} satisfies Meta<typeof CoefficientHistory>;

export default meta;
type Story = StoryObj<typeof meta>;

export const SinglePlant: Story = {
  tags: ["design-sync"],
  args: { periods: SINGLE_PLANT_HISTORY, currentSharingAgreementId: CURRENT_SPORTS_AGREEMENT_ID },
};

export const AcrossPlants: Story = { tags: ["design-sync"], args: { periods: TWO_PLANT_HISTORY } };

export const Loading: Story = { tags: ["design-sync"], args: { periods: undefined, isLoading: true } };

export const LoadFailed: Story = { tags: ["design-sync"], args: { periods: undefined, error: new Error("500") } };

export const Empty: Story = { tags: ["design-sync"], args: { periods: [] } };
