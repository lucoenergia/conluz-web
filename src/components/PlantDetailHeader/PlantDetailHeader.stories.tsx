import type { Decorator, Meta, StoryObj } from "@storybook/react-vite";
import { Box } from "@mui/material";
import { SPARSE_SCHOOL_PLANT, SPORTS_PLANT, SPORTS_PLANT_SUPPLY_NOT_READABLE } from "../../design-system/fixtures/plants";
import { OpenedOnMount } from "../../design-system/storyHelpers";
import { PlantDetailHeader } from "./PlantDetailHeader";

/** A page's full width: the header spans its content column. */
const fullWidth: Decorator = (Story) => (
  <Box sx={{ width: "100%" }}>
    <Story />
  </Box>
);

const meta = {
  title: "Supplies and plants/PlantDetailHeader",
  component: PlantDetailHeader,
  args: { plant: SPORTS_PLANT },
} satisfies Meta<typeof PlantDetailHeader>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Full: Story = { tags: ["design-sync"], decorators: [fullWidth] };

/** For a caller who may manage the plant: the header's menu offers "Editar planta" and "Eliminar planta". */
export const WithActions: Story = {
  tags: ["design-sync"],
  decorators: [fullWidth],
  args: { onEditRequest: () => {}, onDeleteRequest: () => {} },
};

export const SupplyNotReadable: Story = { tags: ["design-sync"], decorators: [fullWidth], args: { plant: SPORTS_PLANT_SUPPLY_NOT_READABLE } };

export const SparseData: Story = { tags: ["design-sync"], decorators: [fullWidth], args: { plant: SPARSE_SCHOOL_PLANT } };

/** Loading and error render the same shell (title fallback, no facts); the page shows the spinner or alert around it. */
export const LoadingOrFailed: Story = { tags: ["design-sync"], decorators: [fullWidth], args: { plant: undefined, isLoading: true } };

/** The details start hidden and have no prop to show them, so the story opens them once mounted. */
export const DetailsExpanded: Story = {
  tags: ["design-sync"],
  render: (args) => (
    <OpenedOnMount selector="button[aria-expanded='false']" sx={{ width: "100%" }}>
      <PlantDetailHeader {...args} />
    </OpenedOnMount>
  ),
};
