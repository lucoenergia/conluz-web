import type { Meta, StoryObj } from "@storybook/react-vite";
import { Box, Typography } from "@mui/material";
import { Stateful } from "../../design-system/storyHelpers";
import { PaginationOutlined } from "./PaginationOutlined";

const meta = {
  title: "Navigation/PaginationOutlined",
  component: PaginationOutlined,
  args: { count: 12, page: 1, handleChange: () => {} },
  // The page lives in state, so the buttons move through the pages.
  render: (args) => (
    <Stateful initial={args.page}>{(page, setPage) => <PaginationOutlined {...args} page={page} handleChange={(_, next) => setPage(next)} />}</Stateful>
  ),
} satisfies Meta<typeof PaginationOutlined>;

export default meta;
type Story = StoryObj<typeof meta>;

export const FirstPage: Story = { tags: ["design-sync"] };

export const MiddlePage: Story = { tags: ["design-sync"], args: { page: 6 } };

export const LastPage: Story = { tags: ["design-sync"], args: { page: 12 } };

export const UnderAList: Story = {
  tags: ["design-sync"],
  args: { count: 5, page: 2 },
  render: (args) => (
    <Box sx={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 2 }}>
      <Typography variant="body2" sx={{ color: "text.secondary" }}>
        Mostrando 11–20 de 47 puntos de suministro
      </Typography>
      <Stateful initial={args.page}>
        {(page, setPage) => <PaginationOutlined {...args} page={page} handleChange={(_, next) => setPage(next)} />}
      </Stateful>
    </Box>
  ),
};
