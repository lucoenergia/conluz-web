import type { Meta, StoryObj } from "@storybook/react-vite";
import { Box } from "@mui/material";
import { PasswordInput } from "./PasswordInput";
import { PasswordPolicyHint } from "./PasswordPolicyHint";

const meta = {
  title: "Forms/PasswordPolicyHint",
  component: PasswordPolicyHint,
  decorators: [
    (Story) => (
      <Box sx={{ maxWidth: 440 }}>
        <Story />
      </Box>
    ),
  ],
  args: { id: "policy-hint" },
} satisfies Meta<typeof PasswordPolicyHint>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { tags: ["design-sync"] };

export const UnderNewPasswordField: Story = {
  tags: ["design-sync"],
  args: { id: "policy-hint-2" },
  render: (args) => (
    <>
      <PasswordInput
        label="Nueva contraseña"
        fullWidth
        autoComplete="new-password"
        defaultValue=""
        slotProps={{ htmlInput: { "aria-describedby": args.id } }}
      />
      <PasswordPolicyHint {...args} />
    </>
  ),
};
