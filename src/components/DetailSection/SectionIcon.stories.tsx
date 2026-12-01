import type { Meta, StoryObj } from "@storybook/react-vite";
import { Icons } from "../../design-system/primitives";
import { colors } from "../../theme/tokens";
import { SectionIcon } from "./SectionIcon";

const meta = {
  title: "Supplies and plants/SectionIcon",
  component: SectionIcon,
} satisfies Meta<typeof SectionIcon>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The default accent: the brand colour on its tint. */
export const Default: Story = { tags: ["design-sync"], args: { icon: Icons.ShowChartRounded } };

/** A section that names its own accent. */
export const WithAccent: Story = {
  tags: ["design-sync"],
  args: { icon: Icons.CalendarMonthRounded, accent: { main: colors.success.main, surface: colors.success.surface } },
};
