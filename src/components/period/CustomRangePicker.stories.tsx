import type { Meta, StoryObj } from "@storybook/react-vite";
import { Box, Typography } from "@mui/material";
import { Stateful } from "../../design-system/storyHelpers";
import { CustomRangePicker } from "./CustomRangePicker";

const meta = {
  title: "Forms/CustomRangePicker",
  component: CustomRangePicker,
  args: {
    open: true,
    anchor: { kind: "month", month: { year: 2026, month: 9 } },
    current: { kind: "custom", from: { year: 2026, month: 7, day: 1 }, to: { year: 2026, month: 8, day: 15 } },
    variant: "popover",
    anchorEl: null,
    onClose: () => {},
    onApply: () => {},
  },
} satisfies Meta<typeof CustomRangePicker>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Opened from the period selector: a popover anchored under it, two months side
 * by side. The anchor box's callback ref sets the anchor as it mounts, so the
 * popover opens with it.
 */
export const Popover: Story = {
  tags: ["design-sync"],
  render: (args) => (
    <Stateful<HTMLElement | null> initial={null}>
      {(anchorEl, setAnchorEl) => (
        <Box sx={{ width: "100%" }}>
          <Box
            ref={setAnchorEl}
            sx={{ width: 320, height: 40, border: 1, borderColor: "divider", borderRadius: 1, px: 1.5, display: "flex", alignItems: "center" }}
          >
            <Typography variant="body2">Rango personalizado</Typography>
          </Box>
          <CustomRangePicker {...args} open={anchorEl !== null} anchorEl={anchorEl} />
        </Box>
      )}
    </Stateful>
  ),
};
