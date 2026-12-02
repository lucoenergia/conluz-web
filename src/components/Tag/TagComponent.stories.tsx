import type { Meta, StoryObj } from "@storybook/react-vite";
import { Box } from "@mui/material";
import { TagComponent } from "./TagComponent";

const meta = {
  title: "Data display/TagComponent",
  component: TagComponent,
} satisfies Meta<typeof TagComponent>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Single: Story = { tags: ["design-sync"], args: { label: "Autoconsumo colectivo" } };

export const TagRow: Story = {
  tags: ["design-sync"],
  render: () => (
    <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap", maxWidth: 420 }}>
      {["Torrent", "Fotovoltaica", "45,6 kW", "Tarifa 2.0TD"].map((label) => (
        <TagComponent key={label} label={label} />
      ))}
    </Box>
  ),
};
