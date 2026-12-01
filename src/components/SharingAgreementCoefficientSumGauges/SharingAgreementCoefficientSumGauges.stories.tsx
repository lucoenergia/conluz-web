import type { Meta, StoryObj } from "@storybook/react-vite";
import { Box } from "@mui/material";
import { SharingAgreementCoefficientSumGauges } from "./SharingAgreementCoefficientSumGauges";

/** The gauges read only each row's share, so a story lists the shares. */
const shares = (...coefficients: number[]) => coefficients.map((coefficient) => ({ coefficient }));

const meta = {
  title: "Sharing agreements/SharingAgreementCoefficientSumGauges",
  component: SharingAgreementCoefficientSumGauges,
  decorators: [
    (Story) => (
      <Box sx={{ maxWidth: 520 }}>
        <Story />
      </Box>
    ),
  ],
} satisfies Meta<typeof SharingAgreementCoefficientSumGauges>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Complete: Story = { tags: ["design-sync"], args: { coefficients: shares(0.25, 0.208333, 0.208333, 0.166667, 0.166667) } };

export const Short: Story = { tags: ["design-sync"], args: { coefficients: shares(0.25, 0.208333, 0.208333, 0.166667, 0.087541) } };

export const Over: Story = { tags: ["design-sync"], args: { coefficients: shares(0.3, 0.25, 0.25, 0.2125) } };

export const Empty: Story = { tags: ["design-sync"], args: { coefficients: [] } };
