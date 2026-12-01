import type { Meta, StoryObj } from "@storybook/react-vite";
import { Box } from "@mui/material";
import { Icons } from "../../design-system/primitives";
import { LabeledIcon } from "../LabeledIcon/LabeledIcon";
import { SupportCard } from "./SupportCard";

const meta = {
  title: "Layout/SupportCard",
  component: SupportCard,
} satisfies Meta<typeof SupportCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Contact: Story = {
  tags: ["design-sync"],
  decorators: [
    (Story) => (
      <Box sx={{ width: "100%" }}>
        <Story />
      </Box>
    ),
  ],
  args: {
    label: "Soporte",
    icon: Icons.SupportAgentRounded,
    children: (
      <>
        <LabeledIcon label="soporte@lucoenergia.es" icon={Icons.MailOutline} />
        <LabeledIcon label="961 23 45 67" icon={Icons.LocalPhone} />
        <LabeledIcon label="L–V, 9:00–14:00" icon={Icons.ScheduleRounded} />
      </>
    ),
  },
};

export const Narrow: Story = {
  tags: ["design-sync"],
  decorators: [
    (Story) => (
      <Box sx={{ width: 420 }}>
        <Story />
      </Box>
    ),
  ],
  args: {
    label: "Ayuda",
    icon: Icons.HelpOutline,
    children: <LabeledIcon label="Preguntas frecuentes" icon={Icons.OpenInNew} />,
  },
};
