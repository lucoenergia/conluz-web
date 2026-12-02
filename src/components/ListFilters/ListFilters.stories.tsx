import type { Meta, StoryObj } from "@storybook/react-vite";
import { OpenedOnMount, Stateful } from "../../design-system/storyHelpers";
import { SearchBar } from "../SearchBar/SearchBar";
import { ListFilters, type ListFilterOption } from "./ListFilters";

// Below LIST_TABLE_MIN_WIDTH the same filters render as a "Filtros" button and a panel of radios.

const STATUS_OPTIONS: ListFilterOption[] = [
  { value: "all", label: "Todos los estados" },
  { value: "active", label: "Activo" },
  { value: "suspended", label: "Suspendido" },
  { value: "pending", label: "Pendiente" },
  { value: "invitationSent", label: "Invitación enviada", nested: true },
  { value: "noEmail", label: "Sin email", nested: true },
];

const ROLE_OPTIONS: ListFilterOption[] = [
  { value: "all", label: "Todos los roles" },
  { value: "COMMUNITY_ADMIN", label: "Administrador" },
  { value: "COMMUNITY_MEMBER", label: "Miembro" },
];

const meta = {
  title: "Forms/ListFilters",
  component: ListFilters,
  args: { filters: [], resultLabel: "" },
} satisfies Meta<typeof ListFilters>;

export default meta;
type Story = StoryObj<typeof meta>;

export const WithSearch: Story = {
  tags: ["design-sync"],
  render: () => (
    <Stateful initial={{ query: "", status: "all", role: "all" }}>
      {(state, setState) => (
        <ListFilters
          search={
            <SearchBar
              value={state.query}
              onChange={(query) => setState({ ...state, query })}
              placeholder="Buscar por nombre, DNI/NIE/NIF o email"
              label="Buscar miembros"
            />
          }
          filters={[
            {
              key: "status",
              label: "Estado",
              value: state.status,
              options: STATUS_OPTIONS,
              onChange: (status) => setState({ ...state, status }),
              width: 280,
            },
            { key: "role", label: "Rol", value: state.role, options: ROLE_OPTIONS, onChange: (role) => setState({ ...state, role }), width: 200 },
          ]}
          resultLabel="Ver 12 miembros"
        />
      )}
    </Stateful>
  ),
};

export const Active: Story = {
  tags: ["design-sync"],
  render: () => (
    <Stateful initial="pending">
      {(status, setStatus) => (
        <ListFilters
          filters={[{ key: "status", label: "Estado", value: status, options: STATUS_OPTIONS, onChange: setStatus, width: 280 }]}
          showClear
          onClear={() => setStatus("all")}
          resultLabel="Ver 3 miembros"
        />
      )}
    </Stateful>
  ),
};

/** Below LIST_TABLE_MIN_WIDTH the counts sit in the panel, so the story opens it once mounted. */
export const WithCounts: Story = {
  tags: ["design-sync"],
  render: () => (
    <OpenedOnMount selector="button[aria-controls]">
      <Stateful initial="all">
        {(status, setStatus) => (
          <ListFilters
            filters={[
              {
                key: "status",
                label: "Estado",
                value: status,
                options: [
                  { value: "all", label: "Todos (14)" },
                  { value: "warnings", label: "Con avisos (4)" },
                  { value: "APPLIED_SAME_DATE", label: "Aplicado · misma fecha (9)" },
                  { value: "NOT_DISTINGUISHABLE", label: "No distinguible (3)" },
                  { value: "NOT_OBSERVABLE", label: "No observable · punto de la planta (1)" },
                ],
                onChange: setStatus,
                width: 320,
              },
            ]}
            resultLabel="Ver 14 puntos"
          />
        )}
      </Stateful>
    </OpenedOnMount>
  ),
};
