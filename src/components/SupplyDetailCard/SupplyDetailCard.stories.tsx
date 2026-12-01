import type { Meta, StoryObj } from "@storybook/react-vite";
import { Box } from "@mui/material";
import { TORRENT_ASSOCIATION_SUPPLY, TORRENT_HOME_SUPPLY } from "../../design-system/fixtures/supplies";
import { SupplyDetailCard } from "./SupplyDetailCard";

const meta = {
  title: "Supplies and plants/SupplyDetailCard",
  component: SupplyDetailCard,
  decorators: [
    (Story) => (
      <Box sx={{ width: 820 }}>
        <Story />
      </Box>
    ),
  ],
} satisfies Meta<typeof SupplyDetailCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  tags: ["design-sync"],
  args: {
    name: TORRENT_HOME_SUPPLY.name ?? undefined,
    cups: TORRENT_HOME_SUPPLY.code,
    address: "Calle del Sol 14, Torrent",
    partitionCoeficient: 3.2541,
  },
};

export const NoCoefficient: Story = {
  tags: ["design-sync"],
  args: { name: TORRENT_ASSOCIATION_SUPPLY.name ?? undefined, cups: TORRENT_ASSOCIATION_SUPPLY.code, address: "Plaza Mayor 2, Torrent" },
};
