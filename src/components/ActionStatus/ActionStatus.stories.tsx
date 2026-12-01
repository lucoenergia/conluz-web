import type { ReactNode } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Box, Chip, Typography } from "@mui/material";
import { ScreenReaderTranscript } from "../../design-system/storyHelpers";
import { ActionStatus } from "./ActionStatus";

const meta = {
  title: "Feedback/ActionStatus",
  component: ActionStatus,
} satisfies Meta<typeof ActionStatus>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * ActionStatus is a visually hidden live region: it paints nothing. Each story
 * shows the action it follows plus a visible transcript of what a screen reader
 * hears, and mounts the real region alongside.
 */
const AfterAgreement = ({ message, chip }: { message: string; chip: ReactNode }) => (
  <Box sx={{ maxWidth: 480, display: "grid", gap: 1.5 }}>
    <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
      <Typography sx={{ fontWeight: 700 }}>Reparto 2026 · Planta Polideportivo</Typography>
      {chip}
    </Box>
    <ScreenReaderTranscript message={message} />
    <ActionStatus message={message} />
  </Box>
);

export const AfterPublish: Story = {
  tags: ["design-sync"],
  args: { message: "Reparto publicado" },
  render: (args) => (
    <AfterAgreement message={args.message} chip={<Chip label="Publicado" color="success" size="small" sx={{ fontWeight: 600 }} />} />
  ),
};

export const Idle: Story = {
  tags: ["design-sync"],
  args: { message: "" },
  render: (args) => <AfterAgreement message={args.message} chip={<Chip label="Borrador" size="small" sx={{ fontWeight: 600 }} />} />,
};
