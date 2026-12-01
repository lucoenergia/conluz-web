import type { Meta, StoryObj } from "@storybook/react-vite";
import { Box } from "@mui/material";
import { ANDRES_MEMBERSHIP, LUCIA_MARTI_MEMBERSHIP, OWNER_ROSTER } from "../../design-system/fixtures/members";
import { Stateful } from "../../design-system/storyHelpers";
import { MemberPicker } from "./MemberPicker";

const meta = {
  title: "Forms/MemberPicker",
  component: MemberPicker,
  decorators: [
    (Story) => (
      <Box sx={{ width: "100%", maxWidth: 480 }}>
        <Story />
      </Box>
    ),
  ],
  args: {
    label: "Nuevo titular",
    emptyText: "No hay ningún otro miembro en esta comunidad al que cambiar el titular.",
    errorText: "No se pudieron cargar los miembros de esta comunidad. Inténtalo más tarde.",
    options: [],
    status: "ready",
    value: null,
    onChange: () => {},
    required: true,
  },
} satisfies Meta<typeof MemberPicker>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The chosen member lives in state, so another one can be picked. */
const pickable: Story["render"] = (args) => (
  <Stateful initial={args.value}>{(value, setValue) => <MemberPicker {...args} value={value} onChange={(m) => setValue(m?.id ?? null)} />}</Stateful>
);

export const Chosen: Story = { tags: ["design-sync"], args: { options: OWNER_ROSTER, value: LUCIA_MARTI_MEMBERSHIP.id }, render: pickable };

export const Empty: Story = { tags: ["design-sync"], args: { options: OWNER_ROSTER }, render: pickable };

export const Loading: Story = { tags: ["design-sync"], args: { status: "loading" } };

export const NobodyToOffer: Story = { tags: ["design-sync"] };

export const RosterFailed: Story = { tags: ["design-sync"], args: { status: "error" } };

export const Refused: Story = {
  tags: ["design-sync"],
  args: { options: OWNER_ROSTER, value: ANDRES_MEMBERSHIP.id, error: "Este miembro ya es el titular del punto." },
};
