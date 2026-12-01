import type { Meta, StoryObj } from "@storybook/react-vite";
import { Box, Typography } from "@mui/material";
import { LOWER_ESTIMATED_PRICE, SEPTEMBER_SUPPLY_METRICS } from "../../design-system/fixtures/energyMetrics";
import { EstimatedPriceLabel } from "./EstimatedPriceLabel";

const meta = {
  title: "Energy figures/EstimatedPriceLabel",
  component: EstimatedPriceLabel,
  decorators: [
    (Story) => (
      <Box sx={{ maxWidth: 360, display: "flex", flexDirection: "column", gap: 1 }}>
        <Story />
      </Box>
    ),
  ],
} satisfies Meta<typeof EstimatedPriceLabel>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { tags: ["design-sync"], args: { estimatedPrice: SEPTEMBER_SUPPLY_METRICS.savings.estimatedPrice } };

export const UnderAnAmount: Story = {
  tags: ["design-sync"],
  args: { estimatedPrice: LOWER_ESTIMATED_PRICE },
  render: (args) => (
    <>
      <Typography variant="body2" sx={{ color: "text.secondary" }}>
        Ahorro estimado este mes
      </Typography>
      <Typography variant="h4" component="p" sx={{ fontWeight: 700 }}>
        72,75 €
      </Typography>
      <EstimatedPriceLabel {...args} />
    </>
  ),
};
