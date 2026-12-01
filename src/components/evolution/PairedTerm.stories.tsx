import type { Meta, StoryObj } from "@storybook/react-vite";
import { Box, Typography } from "@mui/material";
import { PairedTerm } from "./PairedTerm";

const meta = {
  title: "Energy figures/PairedTerm",
  component: PairedTerm,
  args: { term: "De la comunidad", technical: "autoconsumo" },
} satisfies Meta<typeof PairedTerm>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Inline: Story = {
  tags: ["design-sync"],
  render: (args) => (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
      <Typography variant="body2">
        <PairedTerm {...args} />
      </Typography>
      <Typography variant="body2">
        <PairedTerm term="Se fue a la red" technical="excedentes" />
      </Typography>
      <Typography variant="body2">
        <PairedTerm term="De la red" />
      </Typography>
    </Box>
  ),
};

/** As a column header of the period's data table: the technical term and the unit on lines of their own. */
export const Stacked: Story = {
  tags: ["design-sync"],
  args: { unit: "kWh", stacked: true },
  render: (args) => (
    <Box sx={{ display: "flex", gap: 4 }}>
      <Typography variant="body2" component="div" sx={{ fontWeight: 600 }}>
        <PairedTerm {...args} />
      </Typography>
      <Typography variant="body2" component="div" sx={{ fontWeight: 600 }}>
        <PairedTerm term="De la red" unit="kWh" stacked />
      </Typography>
    </Box>
  ),
};
