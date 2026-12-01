import type { Meta, StoryObj } from "@storybook/react-vite";
import { Stateful } from "../../design-system/storyHelpers";
import { FilterChipsBar } from "./FilterChipsBar";

const meta = {
  title: "Forms/FilterChipsBar",
  component: FilterChipsBar,
  args: { value: "all", onChange: () => {} },
  // The chosen chip lives in state, so the chips respond.
  render: (args) => <Stateful initial={args.value}>{(value, setValue) => <FilterChipsBar {...args} value={value} onChange={setValue} />}</Stateful>,
} satisfies Meta<typeof FilterChipsBar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const All: Story = { tags: ["design-sync"] };

export const Active: Story = { tags: ["design-sync"], args: { value: "active" } };

export const Inactive: Story = { tags: ["design-sync"], args: { value: "inactive" } };

export const WithoutIcon: Story = { tags: ["design-sync"], args: { showIcon: false } };
