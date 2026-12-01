import type { Meta, StoryObj } from "@storybook/react-vite";
import { Box } from "@mui/material";
import { Stateful } from "../../design-system/storyHelpers";
import { DAY_YEAR, LAST_12, LAST_30, LAST_7, LATEST, YEAR } from "./historicalPeriod";
import { PeriodSelector } from "./PeriodSelector";

const meta = {
  title: "Forms/PeriodSelector",
  component: PeriodSelector,
  decorators: [
    (Story) => (
      <Box sx={{ width: "100%", maxWidth: 420 }}>
        <Story />
      </Box>
    ),
  ],
  // The member and community pages: the latest published month is September 2026.
  args: {
    anchor: { kind: "month", month: { year: 2026, month: 9 } },
    presets: [LATEST, YEAR, LAST_12],
    selection: { kind: "latest" },
    onSelect: () => {},
  },
  // The selection lives in state, so another period can be chosen.
  render: (args) => (
    <Stateful initial={args.selection}>{(selection, setSelection) => <PeriodSelector {...args} selection={selection} onSelect={setSelection} />}</Stateful>
  ),
} satisfies Meta<typeof PeriodSelector>;

export default meta;
type Story = StoryObj<typeof meta>;

export const LatestMonth: Story = { tags: ["design-sync"] };

export const LastTwelveMonths: Story = { tags: ["design-sync"], args: { selection: { kind: "last12" } } };

export const CustomRange: Story = {
  tags: ["design-sync"],
  args: { selection: { kind: "custom", from: { year: 2026, month: 7, day: 1 }, to: { year: 2026, month: 8, day: 15 } } },
};

/** The plant detail: the distributor has published up to 16 November 2026. */
export const PlantLastSevenDays: Story = {
  tags: ["design-sync"],
  args: { anchor: { kind: "day", day: { year: 2026, month: 11, day: 16 } }, presets: [LAST_7, LAST_30, DAY_YEAR], selection: { kind: "last7" } },
};
