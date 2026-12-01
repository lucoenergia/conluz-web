import type { Meta, StoryObj } from "@storybook/react-vite";
import { Stateful } from "../../design-system/storyHelpers";
import { MonthField } from "./MonthField";

const RECENT_MONTHS = ["2026-11", "2026-10", "2026-09", "2026-08"];

const LABELS_WITH_HOURS: Record<string, string> = {
  "2026-11": "Noviembre de 2026 · 312 de 720 horas",
  "2026-10": "Octubre de 2026 · completo",
  "2026-09": "Septiembre de 2026 · completo",
  "2026-08": "Agosto de 2026 · 702 de 744 horas",
};

const meta = {
  title: "Forms/MonthField",
  component: MonthField,
  args: { selectedMonth: "2026-10", monthOptions: RECENT_MONTHS, onMonthChange: () => {} },
  // The month lives in state, so another one can be chosen.
  render: (args) => (
    <Stateful initial={args.selectedMonth}>{(month, setMonth) => <MonthField {...args} selectedMonth={month} onMonthChange={setMonth} />}</Stateful>
  ),
} satisfies Meta<typeof MonthField>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The surplus claim's month, with the line saying which months it offers. */
export const WithHelperText: Story = {
  tags: ["design-sync"],
  args: { helperText: "Solo meses cerrados. La distribuidora publica cada mes hacia el día 10 del siguiente." },
};

/** A plain month picker, newest month first. */
export const Plain: Story = { tags: ["design-sync"], args: { selectedMonth: "2026-11" } };

/** Each month with how complete its data is, as the hourly curve download offers them. */
export const WithOptionLabels: Story = { tags: ["design-sync"], args: { optionLabel: (option) => LABELS_WITH_HOURS[option] } };

/** The months offered are still being looked up. */
export const Loading: Story = {
  tags: ["design-sync"],
  args: { selectedMonth: "", monthOptions: [], loading: true },
  render: (args) => <MonthField {...args} />,
};
