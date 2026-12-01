import type { Meta, StoryObj } from "@storybook/react-vite";
import { Avatar, Box, Checkbox, Chip } from "@mui/material";
import type { MemberResponse, SupplyResponse } from "../../api/models";
import {
  AMPARO_MEMBER,
  CARMEN_MEMBER,
  JOAN_MEMBER,
  LUCIA_MEMBER,
  TONI_MEMBER,
  VICENT_USER,
} from "../../design-system/fixtures/members";
import { COOPERATIVE_SUPPLY, HOME_SUPPLY, OLD_WAREHOUSE_SUPPLY } from "../../design-system/fixtures/supplies";
import { fontSizes } from "../../theme/tokens";
import { RecordList, type RecordListItem } from "./RecordList";

const rowActions = { label: (item: RecordListItem) => `Más acciones para ${item.title}`, onClick: () => {} };

const initialAvatar = (name: string) => (
  <Avatar sx={{ width: 36, height: 36, bgcolor: "primary.main", fontSize: fontSizes.md }}>{name.charAt(0)}</Avatar>
);

/** A member or user row; the role label is the story's, as the pages derive it from the role. */
const member = (
  { id, fullName, email, enabled }: { id: string; fullName: string; email: string | null; enabled: boolean },
  role: string,
): RecordListItem => ({
  id,
  avatar: initialAvatar(fullName),
  title: fullName,
  status: (
    <Chip label={enabled ? "Activo" : "Inactivo"} color={enabled ? "success" : "error"} size="small" sx={{ fontWeight: 600 }} />
  ),
  fields: [
    { label: "Email", value: email ?? "" },
    { label: "Rol", value: role },
  ],
});

const fromMember = (record: MemberResponse) => ({ ...record, email: record.contactEmail });

const MEMBERS = [
  member(fromMember(LUCIA_MEMBER), "Administradora"),
  member(fromMember(JOAN_MEMBER), "Miembro"),
  member(fromMember(CARMEN_MEMBER), "Miembro"),
];

/** An invited or email-less member, shown by its lines. */
const memberWithLines = (record: MemberResponse, role: string, badge: string): RecordListItem => ({
  id: record.id,
  avatar: initialAvatar(record.fullName),
  title: record.fullName,
  badge: <Chip label={badge} size="small" sx={{ fontWeight: 600 }} />,
  lines: [`${role} · ${record.personalId}`, ...(record.contactEmail ? [record.contactEmail] : [])],
  fields: [],
});

const supplyLink = (supply: SupplyResponse): RecordListItem => ({
  id: supply.id,
  title: supply.name ?? supply.code,
  href: `/supply-points/${supply.id}`,
  lines: [supply.code],
  ...(supply.enabled ? {} : { inactive: true }),
});

const meta = {
  title: "Layout/RecordList",
  component: RecordList,
  // The app draws a record list below 1024 px; a phone-width frame shows it as there.
  decorators: [
    (Story) => (
      <Box sx={{ maxWidth: 390 }}>
        <Story />
      </Box>
    ),
  ],
  args: { label: "Miembros de la comunidad", items: MEMBERS, rowActions },
} satisfies Meta<typeof RecordList>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Members: Story = { tags: ["design-sync"] };

export const WithBadge: Story = {
  tags: ["design-sync"],
  args: {
    label: "Usuarios de la plataforma",
    items: [
      {
        ...member(VICENT_USER, "Miembro"),
        badge: <Chip label="Administrador de plataforma" size="small" variant="outlined" color="primary" />,
      },
    ],
  },
};

export const WithLines: Story = {
  tags: ["design-sync"],
  args: {
    rowActions: { ...rowActions, has: (item) => item.id === AMPARO_MEMBER.id },
    items: [
      memberWithLines(AMPARO_MEMBER, "Miembro", "Invitación enviada"),
      memberWithLines(TONI_MEMBER, "Administrador", "Sin email"),
    ],
  },
};

export const Loading: Story = {
  tags: ["design-sync"],
  args: { items: [], isLoading: true, rowActions: undefined },
};

export const WithSelection: Story = {
  tags: ["design-sync"],
  args: {
    items: MEMBERS.map((item, index) => ({
      ...item,
      selection:
        index < 2 ? <Checkbox checked={index === 0} inputProps={{ "aria-label": `Seleccionar ${item.title}` }} /> : undefined,
    })),
  },
};

export const WithLinks: Story = {
  tags: ["design-sync"],
  args: {
    label: "Puntos de suministro",
    chevron: true,
    rowActions: undefined,
    items: [HOME_SUPPLY, COOPERATIVE_SUPPLY, OLD_WAREHOUSE_SUPPLY].map(supplyLink),
  },
};
