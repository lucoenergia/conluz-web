import type { Meta, StoryObj } from "@storybook/react-vite";
import { Box } from "@mui/material";
import { TORRENT_ASSOCIATION_SUPPLY, TORRENT_BAKERY_SUPPLY, TORRENT_HOME_SUPPLY } from "../../design-system/fixtures/supplies";
import { OpenedOnMount } from "../../design-system/storyHelpers";
import { Stat } from "../Stat/Stat";
import { AppAccordion } from "./AppAccordion";

const meta = {
  title: "Layout/AppAccordion",
  component: AppAccordion,
  decorators: [
    (Story) => (
      <Box sx={{ maxWidth: 420 }}>
        <Story />
      </Box>
    ),
  ],
  args: {
    title: TORRENT_HOME_SUPPLY.name ?? "",
    children: <Stat label="CUPS:" value={TORRENT_HOME_SUPPLY.code} />,
  },
} satisfies Meta<typeof AppAccordion>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Collapsed: Story = { tags: ["design-sync"] };

/** The accordion is uncontrolled and starts collapsed, so the story opens it once mounted. */
export const Expanded: Story = {
  tags: ["design-sync"],
  args: {
    children: (
      <Box sx={{ display: "grid", gap: 1 }}>
        <Stat label="CUPS:" value={TORRENT_HOME_SUPPLY.code} />
        <Stat label="Dirección:" value={TORRENT_HOME_SUPPLY.address} />
        <Stat label="Coeficiente de reparto:" value="2,4500%" />
      </Box>
    ),
  },
  render: (args) => (
    <OpenedOnMount selector=".MuiAccordionSummary-root">
      <AppAccordion {...args} />
    </OpenedOnMount>
  ),
};

export const Stacked: Story = {
  tags: ["design-sync"],
  render: () => (
    <>
      {[TORRENT_HOME_SUPPLY, TORRENT_BAKERY_SUPPLY, TORRENT_ASSOCIATION_SUPPLY].map((supply) => (
        <AppAccordion key={supply.id} title={supply.name ?? ""}>
          <Stat label="CUPS:" value={supply.code} />
        </AppAccordion>
      ))}
    </>
  ),
};
