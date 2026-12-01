import type { Meta, StoryObj } from "@storybook/react-vite";
import { Stack, TextField } from "@mui/material";
import { Stateful } from "../../design-system/storyHelpers";
import { ReadOnlyField } from "./ReadOnlyField";

// Each variant sits next to an editable input, as it does in the app, so the
// difference between the two is what the story shows.
const meta = {
  title: "Forms/ReadOnlyField",
  component: ReadOnlyField,
  render: (args) => (
    <Stack component="form" spacing={3} sx={{ width: "100%", maxWidth: 480 }}>
      <ReadOnlyField {...args} />
      <Stateful initial="ana.garcia@example.com">
        {(value, setValue) => <TextField label="Email" value={value} onChange={(event) => setValue(event.target.value)} fullWidth />}
      </Stateful>
    </Stack>
  ),
} satisfies Meta<typeof ReadOnlyField>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { tags: ["design-sync"], args: { label: "Nombre completo", value: "Ana García Pérez" } };

export const WithHelperText: Story = {
  tags: ["design-sync"],
  args: { label: "DNI/NIE", value: "12345678Z", helperText: "Identifica su cuenta, así que no se cambia desde aquí." },
};

export const NoValue: Story = {
  tags: ["design-sync"],
  args: { label: "Propietario", value: "-", helperText: "Para cambiarlo, usa «Cambiar titular» en el menú del punto de suministro." },
};
