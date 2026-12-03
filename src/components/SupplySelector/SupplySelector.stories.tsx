import type { Meta, StoryObj } from "@storybook/react-vite";
import { Box } from "@mui/material";
import type { SupplyResponse } from "../../api/models";
import {
  ANDRES_HOME_SUPPLY,
  DISABLED_PLAZA_MAYOR_SUPPLY,
  NEIGHBOURHOOD_BAKERY_SUPPLY,
  SPORTS_CENTRE_ROOF_SUPPLY,
  TORRENT_HOME_SUPPLY,
  UNNAMED_SUPPLY,
} from "../../design-system/fixtures/supplies";
import { Stateful } from "../../design-system/storyHelpers";
import { SupplySelector } from "./SupplySelector";

const meta = {
  title: "Forms/SupplySelector",
  component: SupplySelector,
  decorators: [
    (Story) => (
      <Box sx={{ width: "100%", maxWidth: 600 }}>
        <Story />
      </Box>
    ),
  ],
  args: { supplies: [], selected: null, onSelect: () => {} },
  // The chosen supply lives in state, so another one can be picked.
  render: (args) => (
    <Stateful initial={args.selected?.id ?? null}>
      {(selectedId, setSelectedId) => (
        <SupplySelector
          {...args}
          selected={[...(args.viewed ? [args.viewed] : []), ...args.supplies].find((s: SupplyResponse) => s.id === selectedId) ?? null}
          onSelect={setSelectedId}
        />
      )}
    </Stateful>
  ),
} satisfies Meta<typeof SupplySelector>;

export default meta;
type Story = StoryObj<typeof meta>;

export const AllMySupplies: Story = {
  tags: ["design-sync"],
  args: { supplies: [TORRENT_HOME_SUPPLY, NEIGHBOURHOOD_BAKERY_SUPPLY, SPORTS_CENTRE_ROOF_SUPPLY] },
};

export const OneSupplyChosen: Story = {
  tags: ["design-sync"],
  args: { supplies: [TORRENT_HOME_SUPPLY, NEIGHBOURHOOD_BAKERY_SUPPLY, UNNAMED_SUPPLY], selected: TORRENT_HOME_SUPPLY },
};

export const PlantSupplyChosen: Story = {
  tags: ["design-sync"],
  args: { supplies: [TORRENT_HOME_SUPPLY, SPORTS_CENTRE_ROOF_SUPPLY], selected: SPORTS_CENTRE_ROOF_SUPPLY },
};

/** A community admin who opened another member's supply from its detail page (#252). */
export const ViewedByAnAdmin: Story = {
  tags: ["design-sync"],
  args: { supplies: [TORRENT_HOME_SUPPLY, NEIGHBOURHOOD_BAKERY_SUPPLY], viewed: ANDRES_HOME_SUPPLY, selected: ANDRES_HOME_SUPPLY },
};

/** "Datos de hoy" shows one supply at a time, so it leaves out "Todos mis puntos" (#432). */
export const WithoutAll: Story = {
  tags: ["design-sync"],
  args: { supplies: [TORRENT_HOME_SUPPLY, NEIGHBOURHOOD_BAKERY_SUPPLY], selected: NEIGHBOURHOOD_BAKERY_SUPPLY, showAll: false },
};

/**
 * "Mi consumo y ahorro" lists a supply that left the community with a dated
 * exit, after the enabled ones, tagged with its status; the footer says it has
 * data only until then (#474).
 */
export const DisabledSupplyListed: Story = {
  tags: ["design-sync"],
  args: {
    supplies: [TORRENT_HOME_SUPPLY, NEIGHBOURHOOD_BAKERY_SUPPLY, DISABLED_PLAZA_MAYOR_SUPPLY],
    selected: DISABLED_PLAZA_MAYOR_SUPPLY,
  },
};
