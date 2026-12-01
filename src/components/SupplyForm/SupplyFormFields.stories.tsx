import type { Meta, StoryObj } from "@storybook/react-vite";
import { Box } from "@mui/material";
import { ANDRES_MEMBERSHIP, LUCIA_MARTI_MEMBERSHIP, SOLER_BAKERY_MEMBERSHIP } from "../../design-system/fixtures/members";
import { TORRENT_ASSOCIATION_SUPPLY, TORRENT_HOME_SUPPLY } from "../../design-system/fixtures/supplies";
import { Stateful } from "../../design-system/storyHelpers";
import { EMPTY_SUPPLY_FIELD_VALUES } from "./supplyFields";
import { SupplyFormFields } from "./SupplyFormFields";

const ROSTER = [ANDRES_MEMBERSHIP, LUCIA_MARTI_MEMBERSHIP, SOLER_BAKERY_MEMBERSHIP];

const meta = {
  title: "Forms/SupplyFormFields",
  component: SupplyFormFields,
  // The fields sit in a form overlay, stacked with its gap.
  decorators: [
    (Story) => (
      <Box component="form" sx={{ width: "100%", maxWidth: 520, display: "flex", flexDirection: "column", gap: 2 }}>
        <Story />
      </Box>
    ),
  ],
  args: {
    values: EMPTY_SUPPLY_FIELD_VALUES,
    onChange: () => {},
    owner: { mode: "choose", status: "ready", options: ROSTER },
  },
  // The values live in state, so every field takes input.
  render: (args) => (
    <Stateful initial={args.values}>
      {(values, setValues) => <SupplyFormFields {...args} values={values} onChange={(field, value) => setValues({ ...values, [field]: value })} />}
    </Stateful>
  ),
} satisfies Meta<typeof SupplyFormFields>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Create: Story = { tags: ["design-sync"] };

/** Editing shows the owner the supply already has; it is changed by transferring the supply. */
export const Edit: Story = {
  tags: ["design-sync"],
  args: {
    values: {
      name: TORRENT_HOME_SUPPLY.name ?? "",
      cups: TORRENT_HOME_SUPPLY.code,
      address: TORRENT_HOME_SUPPLY.address,
      addressRef: "1234567YJ2713S0001AB",
      ownerId: null,
    },
    owner: { mode: "show", fullName: LUCIA_MARTI_MEMBERSHIP.fullName },
  },
};

/** The CUPS of a supply the community already has. */
export const Refused: Story = {
  tags: ["design-sync"],
  args: {
    values: {
      name: TORRENT_ASSOCIATION_SUPPLY.name ?? "",
      cups: TORRENT_HOME_SUPPLY.code,
      address: TORRENT_ASSOCIATION_SUPPLY.address,
      addressRef: "",
      ownerId: ANDRES_MEMBERSHIP.id,
    },
    fieldErrors: { cups: "Ya hay un punto de suministro con este CUPS en la comunidad." },
  },
};
