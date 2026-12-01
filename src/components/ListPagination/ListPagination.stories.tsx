import type { Meta, StoryObj } from "@storybook/react-vite";
import { Stateful } from "../../design-system/storyHelpers";
import { ListPagination } from "./ListPagination";

const meta = {
  title: "Navigation/ListPagination",
  component: ListPagination,
  // Each story holds the page in state, so the controls move through the pages.
  render: (args) => <Stateful initial={args.page}>{(page, setPage) => <ListPagination {...args} page={page} onChange={setPage} />}</Stateful>,
} satisfies Meta<typeof ListPagination>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Members: Story = {
  tags: ["design-sync"],
  args: { page: 2, pageCount: 6, total: 128, noun: { one: "miembro", other: "miembros" }, onChange: () => {} },
};

export const Communities: Story = {
  tags: ["design-sync"],
  args: { page: 1, pageCount: 2, total: 26, noun: { one: "comunidad", other: "comunidades" }, onChange: () => {} },
};
