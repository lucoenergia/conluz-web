import type { Meta, StoryObj } from "@storybook/react-vite";
import { Box, Typography } from "@mui/material";
import { StateMark } from "./StateMark";

const KEY = [
  ["ring", "Sin datos: no hay lecturas"],
  ["dot", "Cero medido"],
  ["asterisk", "Datos parciales"],
] as const;

const meta = {
  title: "Energy figures/StateMark",
  component: StateMark,
} satisfies Meta<typeof StateMark>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The key under the evolution charts: each mark beside the words that say the same. */
export const Key: Story = {
  tags: ["design-sync"],
  args: { kind: "ring" },
  render: () => (
    <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0, display: "flex", flexDirection: "column", gap: 1 }}>
      {KEY.map(([kind, text]) => (
        <Box component="li" key={kind} sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          <StateMark kind={kind} />
          <Typography variant="body2">{text}</Typography>
        </Box>
      ))}
    </Box>
  ),
};
