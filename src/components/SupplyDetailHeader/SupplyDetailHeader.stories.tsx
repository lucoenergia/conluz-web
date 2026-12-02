import type { Decorator, Meta, StoryObj } from "@storybook/react-vite";
import { Box } from "@mui/material";
import {
  DISABLED_PLAZA_MAYOR_SUPPLY,
  PLANT_ROOF_SUPPLY,
  TORRENT_HOME_SUPPLY,
  UNDATED_DISABLED_SUPPLY,
} from "../../design-system/fixtures/supplies";
import { OpenedOnMount } from "../../design-system/storyHelpers";
import { SupplyDetailHeader } from "./SupplyDetailHeader";

/** A page's full width: the header spans its content column. */
const fullWidth: Decorator = (Story) => (
  <Box sx={{ width: "100%" }}>
    <Story />
  </Box>
);

const meta = {
  title: "Supplies and plants/SupplyDetailHeader",
  component: SupplyDetailHeader,
  args: { supplyPoint: TORRENT_HOME_SUPPLY },
} satisfies Meta<typeof SupplyDetailHeader>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Active: Story = { tags: ["design-sync"], decorators: [fullWidth] };

/** Opens the header's kebab menu once mounted, with room below for it to drop into. */
const withMenuOpen: Story["render"] = (args) => (
  <OpenedOnMount selector="button[aria-label='Más opciones del punto de suministro']" sx={{ width: "100%", minHeight: 260 }}>
    <SupplyDetailHeader {...args} />
  </OpenedOnMount>
);

/** For a caller the supply reports canDelete to: the menu holds "Eliminar punto de suministro". */
export const Deletable: Story = { tags: ["design-sync"], args: { onDeleteRequest: () => {} }, render: withMenuOpen };

/**
 * For a community admin, to whom the supply reports canTransferOwnership, canEdit and canDelete: the
 * menu holds "Cambiar titular", then the status action that applies, "Dar de baja" for an enabled
 * supply (#472), then "Eliminar punto de suministro" below a divider.
 */
export const Transferable: Story = {
  tags: ["design-sync"],
  args: {
    onTransferRequest: () => {},
    statusActions: ["disable"],
    onStatusRequest: () => {},
    onDeleteRequest: () => {},
  },
  render: withMenuOpen,
};

/**
 * A disabled supply whose baja is dated, for a community admin: the menu offers "Reactivar" and the
 * correction of the date it left, "Corregir fecha de baja" (#472).
 */
export const DisabledWithStatusActions: Story = {
  tags: ["design-sync"],
  args: {
    supplyPoint: DISABLED_PLAZA_MAYOR_SUPPLY,
    statusActions: ["enable", "correct"],
    onStatusRequest: () => {},
  },
  render: withMenuOpen,
};

/** For a caller who may read the supply, which backs no plant: "Ver datos de hoy" sits beside the menu (#432). */
export const WithTodayData: Story = {
  tags: ["design-sync"],
  decorators: [fullWidth],
  args: { todayHref: `/today?supplyId=${TORRENT_HOME_SUPPLY.id}`, onDeleteRequest: () => {} },
};

/** A disabled supply says, in a neutral chip, since when it is out of its community (UI-SUP-013). */
export const Inactive: Story = { tags: ["design-sync"], decorators: [fullWidth], args: { supplyPoint: DISABLED_PLAZA_MAYOR_SUPPLY } };

/** Disabled before status changes were dated: "Dado de baja", with no date. */
export const InactiveUndated: Story = {
  tags: ["design-sync"],
  decorators: [fullWidth],
  args: { supplyPoint: UNDATED_DISABLED_SUPPLY },
};

/** A plant's own supply is tagged "Punto de planta", linked to the plant when the caller may open it. */
export const PlantSupply: Story = {
  tags: ["design-sync"],
  decorators: [fullWidth],
  args: { supplyPoint: PLANT_ROOF_SUPPLY, plantHref: `/production/${PLANT_ROOF_SUPPLY.plant?.id}` },
};

/** Loading and error render the same shell (title fallback, no facts); the page shows the spinner or alert around it. */
export const LoadingOrFailed: Story = {
  tags: ["design-sync"],
  decorators: [fullWidth],
  args: { supplyPoint: undefined, isLoading: true },
};

/** The details start hidden and have no prop to show them, so the story opens them once mounted. */
export const DetailsExpanded: Story = {
  tags: ["design-sync"],
  render: (args) => (
    <OpenedOnMount selector="button[aria-expanded='false']" sx={{ width: "100%" }}>
      <SupplyDetailHeader {...args} />
    </OpenedOnMount>
  ),
};
