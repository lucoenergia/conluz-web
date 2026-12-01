import type { Meta, StoryObj } from "@storybook/react-vite";
import { Box } from "@mui/material";
import { Stateful } from "../../design-system/storyHelpers";
import { AppDatePicker } from "./AppDatePicker";

const meta = {
  title: "Forms/AppDatePicker",
  component: AppDatePicker,
  decorators: [
    (Story) => (
      <Box sx={{ width: "100%", maxWidth: 360, display: "flex", flexDirection: "column", gap: 2 }}>
        <Story />
      </Box>
    ),
  ],
  args: { label: "Fecha de aplicación", value: null, onChange: () => {} },
  // The day lives in state, so the picker takes a new one.
  render: (args) => <Stateful initial={args.value}>{(value, setValue) => <AppDatePicker {...args} value={value} onChange={setValue} />}</Stateful>,
} satisfies Meta<typeof AppDatePicker>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A coefficient's application date: no day after today in Madrid. */
export const NoFutureDate: Story = {
  tags: ["design-sync"],
  args: { value: "2026-03-01", disableFuture: true, size: "small", helperText: "No se permiten fechas futuras" },
};

/** Empty, as a dialog opens it. */
export const Empty: Story = {
  tags: ["design-sync"],
  args: { label: "Fecha de cierre", disableFuture: true, size: "small" },
};

/** A day the form refuses, with the reason under it. */
export const WithError: Story = {
  tags: ["design-sync"],
  args: {
    label: "Fecha del cambio en la distribuidora",
    value: "2026-03-01",
    disableFuture: true,
    required: true,
    error: true,
    helperText: "La fecha del cambio no puede ser posterior a hoy.",
  },
};

/** While a save is in flight, the field cannot be changed. */
export const ReadOnly: Story = {
  tags: ["design-sync"],
  args: { label: "Fecha de conexión", value: "2025-03-14", readOnly: true, size: "small" },
  render: (args) => <AppDatePicker {...args} />,
};
