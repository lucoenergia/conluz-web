import type { Meta, StoryObj } from "@storybook/react-vite";
import { Box } from "@mui/material";
import {
  SEPTEMBER_MEMBERSHIP_WITH_PLANT_METRICS,
  SEPTEMBER_NOTHING_ASSIGNED_METRICS,
  SEPTEMBER_PLANT_SUPPLY_METRICS,
  SEPTEMBER_SUPPLY_METRICS,
  SEPTEMBER_USED_EVERYTHING_METRICS,
} from "../../design-system/fixtures/energyMetrics";
import { PeriodUsageCard } from "./PeriodUsageCard";

const meta = {
  title: "Energy figures/PeriodUsageCard",
  component: PeriodUsageCard,
  decorators: [
    (Story) => (
      <Box sx={{ width: "100%", maxWidth: 720 }}>
        <Story />
      </Box>
    ),
  ],
} satisfies Meta<typeof PeriodUsageCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Available: Story = { tags: ["design-sync"], args: { metrics: SEPTEMBER_SUPPLY_METRICS } };

/** "Todos mis puntos": the membership's figures, which leave the plant's own supply out of the headline. */
export const AllSuppliesWithAPlant: Story = { tags: ["design-sync"], args: { metrics: SEPTEMBER_MEMBERSHIP_WITH_PLANT_METRICS } };

export const UsedEverything: Story = { tags: ["design-sync"], args: { metrics: SEPTEMBER_USED_EVERYTHING_METRICS } };

export const NothingAssigned: Story = { tags: ["design-sync"], args: { metrics: SEPTEMBER_NOTHING_ASSIGNED_METRICS } };

export const PlantSupply: Story = { tags: ["design-sync"], args: { metrics: SEPTEMBER_PLANT_SUPPLY_METRICS } };
