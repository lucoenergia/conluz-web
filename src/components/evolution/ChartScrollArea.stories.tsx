import type { Meta, StoryObj } from "@storybook/react-vite";
import { Box, Typography } from "@mui/material";
import { colors } from "../../theme/tokens";
import { ChartScrollArea } from "./ChartScrollArea";

/** A bar per day with its day number under it, as a chart's axis labels it. */
const Bars = ({ count }: { count: number }) => (
  <Box sx={{ display: "flex", alignItems: "flex-end", gap: "6px", px: 1 }}>
    {Array.from({ length: count }, (_, index) => (
      <Box key={index} sx={{ width: 14, display: "flex", flexDirection: "column", alignItems: "center", gap: 0.5 }}>
        <Box sx={{ width: 14, height: 30 + ((index * 37) % 90), bgcolor: colors.success.vivid, borderRadius: "2px 2px 0 0" }} />
        <Typography variant="caption" sx={{ color: colors.text.secondary, fontSize: 10 }}>
          {index + 1}
        </Typography>
      </Box>
    ))}
  </Box>
);

const meta = {
  title: "Charts/ChartScrollArea",
  component: ChartScrollArea,
} satisfies Meta<typeof ChartScrollArea>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Narrower than its content: the chart scrolls inside the area, never the page. */
export const Scrolls: Story = {
  tags: ["design-sync"],
  decorators: [
    (Story) => (
      <Box sx={{ width: 320, border: `1px dashed ${colors.border.light}` }}>
        <Story />
      </Box>
    ),
  ],
  args: { minWidth: 620, children: <Bars count={31} /> },
};

/** Wide enough: nothing scrolls. */
export const Fits: Story = {
  tags: ["design-sync"],
  decorators: [
    (Story) => (
      <Box sx={{ width: 420, border: `1px dashed ${colors.border.light}` }}>
        <Story />
      </Box>
    ),
  ],
  args: { minWidth: 300, children: <Bars count={12} /> },
};
