import type { Meta, StoryObj } from "@storybook/react-vite";
import { Box } from "@mui/material";
import { OpenedOnMount } from "../../design-system/storyHelpers";
import { LoadingStat } from "../Stat/LoadingStat";
import { LoadingAppAccordion } from "./LoadingAppAccordion";

const meta = {
  title: "Layout/LoadingAppAccordion",
  component: LoadingAppAccordion,
  decorators: [
    (Story) => (
      <Box sx={{ maxWidth: 420 }}>
        <Story />
      </Box>
    ),
  ],
  args: { children: <LoadingStat label="CUPS:" /> },
} satisfies Meta<typeof LoadingAppAccordion>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Collapsed: Story = { tags: ["design-sync"] };

/** The accordion is uncontrolled and starts collapsed, so the story opens it once mounted. */
export const Expanded: Story = {
  tags: ["design-sync"],
  args: {
    children: (
      <Box sx={{ display: "grid", gap: 1 }}>
        <LoadingStat label="CUPS:" />
        <LoadingStat label="Dirección:" />
        <LoadingStat label="Coeficiente de reparto:" />
      </Box>
    ),
  },
  render: (args) => (
    <OpenedOnMount selector=".MuiAccordionSummary-root">
      <LoadingAppAccordion {...args} />
    </OpenedOnMount>
  ),
};
