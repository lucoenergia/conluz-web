import type { Meta, StoryObj } from "@storybook/react-vite";
import { Table, TableBody, TableCell, TableContainer, TableHead, TableRow } from "@mui/material";
import { TORRENT_HOME_SUPPLY } from "../../design-system/fixtures/supplies";
import { ListTableHeaderText } from "./ListTableHeaderText";

const meta = {
  title: "Data display/ListTableHeaderText",
  component: ListTableHeaderText,
  args: { children: "Punto de suministro" },
} satisfies Meta<typeof ListTableHeaderText>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Single: Story = { tags: ["design-sync"] };

export const InATableHead: Story = {
  tags: ["design-sync"],
  render: () => (
    <TableContainer sx={{ minWidth: 560 }}>
      <Table>
        <TableHead>
          <TableRow>
            <TableCell>
              <ListTableHeaderText>Nombre</ListTableHeaderText>
            </TableCell>
            <TableCell>
              <ListTableHeaderText>CUPS</ListTableHeaderText>
            </TableCell>
            <TableCell>
              <ListTableHeaderText>Estado</ListTableHeaderText>
            </TableCell>
            <TableCell align="center">
              <ListTableHeaderText>Acciones</ListTableHeaderText>
            </TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          <TableRow>
            <TableCell>{TORRENT_HOME_SUPPLY.name}</TableCell>
            <TableCell>{TORRENT_HOME_SUPPLY.code}</TableCell>
            <TableCell>Activo</TableCell>
            <TableCell align="center">—</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </TableContainer>
  ),
};
