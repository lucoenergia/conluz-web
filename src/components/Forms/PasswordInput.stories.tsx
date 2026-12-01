import type { Meta, StoryObj } from "@storybook/react-vite";
import { Box, type OutlinedTextFieldProps } from "@mui/material";
import { PasswordInput } from "./PasswordInput";

// TextFieldProps is a union of the three variants, which Storybook's args reduce
// to never; the stories use the outlined variant, the field's default.
const meta = {
  title: "Forms/PasswordInput",
  component: PasswordInput,
  decorators: [
    (Story) => (
      <Box sx={{ maxWidth: 400 }}>
        <Story />
      </Box>
    ),
  ],
  args: { label: "Contraseña", fullWidth: true, autoComplete: "current-password", defaultValue: "" },
} satisfies Meta<Omit<OutlinedTextFieldProps, "variant">>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = { tags: ["design-sync"] };

export const Filled: Story = { tags: ["design-sync"], args: { defaultValue: "el gato duerme junto a la ventana" } };

export const WithError: Story = {
  tags: ["design-sync"],
  args: {
    label: "Confirmar contraseña",
    required: true,
    autoComplete: "new-password",
    defaultValue: "el gato duerme",
    error: true,
    helperText: "Las contraseñas no coinciden",
  },
};

export const Disabled: Story = {
  tags: ["design-sync"],
  args: { autoComplete: undefined, disabled: true, defaultValue: "contraseña guardada" },
};
