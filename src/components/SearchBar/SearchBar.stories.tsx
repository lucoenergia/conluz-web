import type { Meta, StoryObj } from "@storybook/react-vite";
import { Box } from "@mui/material";
import { Stateful } from "../../design-system/storyHelpers";
import { FilterChipsBar } from "../FilterChips/FilterChipsBar";
import { SearchBar } from "./SearchBar";

const meta = {
  title: "Forms/SearchBar",
  component: SearchBar,
  args: { value: "", onChange: () => {}, placeholder: "Buscar punto de suministro..." },
  // The query lives in state, so the field takes typing.
  render: (args) => <Stateful initial={args.value}>{(value, setValue) => <SearchBar {...args} value={value} onChange={setValue} />}</Stateful>,
} satisfies Meta<typeof SearchBar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = { tags: ["design-sync"] };

export const WithQuery: Story = { tags: ["design-sync"], args: { value: "Torrent" } };

export const CustomPlaceholder: Story = {
  tags: ["design-sync"],
  args: { placeholder: "Buscar miembro por nombre o email...", label: "Buscar miembro" },
};

export const WithFilters: Story = {
  tags: ["design-sync"],
  render: (args) => (
    <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 2 }}>
      <Stateful initial={args.value}>{(value, setValue) => <SearchBar {...args} value={value} onChange={setValue} />}</Stateful>
      <Stateful<"all" | "active" | "inactive"> initial="active">{(value, setValue) => <FilterChipsBar value={value} onChange={setValue} />}</Stateful>
    </Box>
  ),
};
