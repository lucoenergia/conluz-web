import type { Meta, StoryObj } from "@storybook/react-vite";
import { Box, Stack } from "@mui/material";
import { Icons } from "../../design-system/primitives";
import { LabeledIcon } from "./LabeledIcon";

const meta = {
  title: "Data display/LabeledIcon",
  component: LabeledIcon,
} satisfies Meta<typeof LabeledIcon>;

export default meta;
type Story = StoryObj<typeof meta>;

export const IconLeft: Story = { tags: ["design-sync"], args: { label: "Mi perfil", icon: Icons.Person } };

export const IconRight: Story = {
  tags: ["design-sync"],
  decorators: [
    (Story) => (
      <Box sx={{ width: 280 }}>
        <Story />
      </Box>
    ),
  ],
  args: { label: "Ver detalle", icon: Icons.ChevronRight, iconPosition: "right" },
};

export const SpaceBetween: Story = {
  tags: ["design-sync"],
  decorators: [
    (Story) => (
      <Box sx={{ width: 320 }}>
        <Story />
      </Box>
    ),
  ],
  args: { label: "Soporte técnico", icon: Icons.HeadsetMic, iconPosition: "right", justify: "between" },
};

export const SupportCardHeading: Story = {
  tags: ["design-sync"],
  args: { label: "Contacto por correo", icon: Icons.Email, labelSize: "1.5rem" },
};

export const Compact: Story = {
  tags: ["design-sync"],
  args: { label: "Calle del Sol 14, Torrent", icon: Icons.LocationOn, variant: "compact", labelSize: "0.875rem" },
  render: (args) => (
    <Stack spacing={0.5}>
      <LabeledIcon {...args} />
      <LabeledIcon {...args} label="45,6 kW nominales" icon={Icons.Bolt} />
      <LabeledIcon {...args} label="Conectada el 12 mar 2024" icon={Icons.CalendarToday} />
    </Stack>
  ),
};
