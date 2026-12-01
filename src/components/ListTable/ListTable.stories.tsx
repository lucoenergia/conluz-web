import type { Meta, StoryObj } from "@storybook/react-vite";
import { Avatar, Checkbox, Chip, Typography } from "@mui/material";
import { fontSizes } from "../../theme/tokens";
import { ListTable, type ListTableColumn, type ListTableTitle } from "./ListTable";

/** A row of the members table; the role label is the story's, as the pages derive it from the role. */
type Member = { id: string; name: string; email: string; role: string; enabled: boolean };

const members: Member[] = [
  { id: "1", name: "Lucía Ferrer", email: "lucia.ferrer@example.org", role: "Administración", enabled: true },
  { id: "2", name: "Andrés Molina", email: "andres.molina@example.org", role: "Miembro", enabled: true },
  { id: "3", name: "Carmen Ruiz", email: "carmen.ruiz@example.org", role: "Miembro", enabled: false },
];

const title: ListTableTitle<Member> = {
  header: "Miembro",
  text: (m) => m.name,
  leading: (m) => <Avatar sx={{ width: 36, height: 36, bgcolor: "primary.main", fontSize: fontSizes.md }}>{m.name.charAt(0)}</Avatar>,
  secondary: (m) => [m.email],
};

const columns: ListTableColumn<Member>[] = [
  { key: "role", header: "Rol", render: (m) => <Typography variant="body2">{m.role}</Typography> },
  {
    key: "status",
    header: "Estado",
    render: (m) => (
      <Chip label={m.enabled ? "Activo" : "Inactivo"} color={m.enabled ? "success" : "error"} size="small" sx={{ fontWeight: 600 }} />
    ),
  },
];

const selected = new Set(["1"]);

const meta = {
  title: "Data display/ListTable",
  component: ListTable<Member>,
  args: {
    rows: members,
    getRowKey: (m) => m.id,
    title,
    columns,
    isLoading: false,
    rowActions: { label: (m) => `Más acciones para ${m.name}`, onClick: () => {} },
  },
} satisfies Meta<typeof ListTable<Member>>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Members: Story = { tags: ["design-sync"] };

export const Loading: Story = { tags: ["design-sync"], args: { rows: [], isLoading: true } };

export const WithSelection: Story = {
  tags: ["design-sync"],
  args: {
    selection: {
      header: <Checkbox indeterminate inputProps={{ "aria-label": "Seleccionar todo" }} />,
      render: (m) => (m.enabled ? <Checkbox checked={selected.has(m.id)} inputProps={{ "aria-label": `Seleccionar ${m.name}` }} /> : null),
    },
  },
};
