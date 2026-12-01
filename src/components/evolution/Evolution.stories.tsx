import type { Meta, StoryObj } from "@storybook/react-vite";
import { Box, Typography } from "@mui/material";
import { SEPTEMBER_SUPPLY_METRICS } from "../../design-system/fixtures/energyMetrics";
import { LAST_12_MONTHS_TO_SEPTEMBER_2026_VIEW, SEPTEMBER_2026_DAILY_VIEW } from "../../design-system/fixtures/consumptionViews";
import { sxStyles } from "../../theme/sx";
import { EstimatedPriceLabel } from "../EnergyFigures/EstimatedPriceLabel";
import { CONSUMPTION_EVOLUTION_COPY, CONSUMPTION_LOOK } from "./consumptionSeries";
import { Evolution } from "./Evolution";

const meta = {
  title: "Charts/Evolution",
  component: Evolution,
  args: {
    view: SEPTEMBER_2026_DAILY_VIEW,
    look: CONSUMPTION_LOOK,
    copy: CONSUMPTION_EVOLUTION_COPY,
    extraLines: [],
    priceLabel: <EstimatedPriceLabel estimatedPrice={SEPTEMBER_SUPPLY_METRICS.savings.estimatedPrice} />,
  },
  // The evolution card the page draws around it.
  render: (args) => (
    <Box
      component="section"
      sx={{ ...sxStyles.softPanel, boxSizing: "border-box", width: "100%", minWidth: 0, display: "flex", flexDirection: "column", gap: 1.5 }}
    >
      <Typography variant="h6" component="h2">
        {args.view.granularity === "monthly" ? CONSUMPTION_EVOLUTION_COPY.title.monthly : CONSUMPTION_EVOLUTION_COPY.title.daily}
      </Typography>
      <Evolution {...args} />
    </Box>
  ),
} satisfies Meta<typeof Evolution>;

export default meta;
type Story = StoryObj<typeof meta>;

export const DayByDay: Story = { tags: ["design-sync"] };

export const MonthByMonth: Story = { tags: ["design-sync"], args: { view: LAST_12_MONTHS_TO_SEPTEMBER_2026_VIEW } };
