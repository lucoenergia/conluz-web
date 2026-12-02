import type { Meta, StoryObj } from "@storybook/react-vite";
import { Avatar } from "@mui/material";
import { Icons } from "../../design-system/icons";
import type { MemberResponse } from "../../api/models";
import { CARMEN_MEMBER, JOAN_MEMBER, LUCIA_MEMBER } from "../../design-system/fixtures/members";
import { fontSizes } from "../../theme/tokens";
import { EmptyState } from "../EmptyState/EmptyState";
import { ListPagination } from "../ListPagination/ListPagination";
import { ListTable } from "../ListTable/ListTable";
import { RecordList } from "../RecordList/RecordList";
import { ResponsiveRecordList } from "./ResponsiveRecordList";

/** A member as both renderings show it; the role label is the story's, as the pages derive it from the role. */
const row = (member: MemberResponse, role: string) => ({
  id: member.id,
  name: member.fullName,
  email: member.contactEmail ?? "",
  role,
});

const members = [row(LUCIA_MEMBER, "Administradora"), row(JOAN_MEMBER, "Miembro"), row(CARMEN_MEMBER, "Miembro")];

const avatar = (name: string) => (
  <Avatar sx={{ width: 36, height: 36, bgcolor: "primary.main", fontSize: fontSizes.md }}>{name.charAt(0)}</Avatar>
);
const noop = () => {};

const wide = (
  <ListTable
    rows={members}
    getRowKey={(m) => m.id}
    isLoading={false}
    title={{ header: "Miembro", text: (m) => m.name, leading: (m) => avatar(m.name), secondary: (m) => [m.email] }}
    columns={[{ key: "role", header: "Rol", render: (m) => m.role }]}
    rowActions={{ label: (m) => `Más acciones para ${m.name}`, onClick: noop }}
  />
);

const narrow = (
  <RecordList
    label="Miembros de la comunidad"
    items={members.map((m) => ({ id: m.id, title: m.name, avatar: avatar(m.name), lines: [m.role, m.email] }))}
    rowActions={{ label: (item) => `Más acciones para ${item.title}`, onClick: noop }}
  />
);

const meta = {
  title: "Layout/ResponsiveRecordList",
  component: ResponsiveRecordList,
  args: { narrow, wide },
} satisfies Meta<typeof ResponsiveRecordList>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The last page of a long list: its three rows and the pagination under them. */
export const Members: Story = {
  tags: ["design-sync"],
  args: {
    footer: <ListPagination page={3} pageCount={3} total={53} noun={{ one: "miembro", other: "miembros" }} onChange={noop} />,
  },
};

export const Empty: Story = {
  tags: ["design-sync"],
  args: { empty: <EmptyState icon={Icons.People} title="No hay miembros en esta comunidad" /> },
};

export const LoadFailed: Story = {
  tags: ["design-sync"],
  args: { error: { message: "No se pudieron cargar los miembros.", onRetry: noop } },
};
