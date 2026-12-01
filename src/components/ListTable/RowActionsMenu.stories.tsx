import type { Meta, StoryObj } from "@storybook/react-vite";
import { Box, Divider, IconButton, ListItemIcon, ListItemText, MenuItem } from "@mui/material";
import { Icons } from "../../design-system/primitives";
import { Stateful } from "../../design-system/storyHelpers";
import { RowActionsMenu } from "./RowActionsMenu";

const meta = {
  title: "Data display/RowActionsMenu",
  component: RowActionsMenu,
  args: { anchorEl: null, onClose: () => {}, children: null },
} satisfies Meta<typeof RowActionsMenu>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Opened at a row's kebab: the button's callback ref sets the anchor as it mounts, so the menu opens with it. */
export const OpenOnARow: Story = {
  tags: ["design-sync"],
  render: () => (
    <Stateful<HTMLElement | null> initial={null}>
      {(anchor, setAnchor) => (
        <Box sx={{ display: "flex", justifyContent: "flex-end", alignItems: "flex-start", pr: 4, pt: 4, minHeight: 240 }}>
          <IconButton ref={setAnchor} aria-label="Más acciones para Lucía Ferrer" onClick={(event) => setAnchor(event.currentTarget)}>
            <Icons.MoreVert />
          </IconButton>
          <RowActionsMenu anchorEl={anchor} onClose={() => setAnchor(null)}>
            <MenuItem>
              <ListItemIcon>
                <Icons.EditOutlined fontSize="small" />
              </ListItemIcon>
              <ListItemText>Editar</ListItemText>
            </MenuItem>
            <MenuItem>
              <ListItemIcon>
                <Icons.Block fontSize="small" />
              </ListItemIcon>
              <ListItemText>Desactivar</ListItemText>
            </MenuItem>
            <Divider />
            <MenuItem sx={{ color: "error.main" }}>
              <ListItemIcon sx={{ color: "error.main" }}>
                <Icons.DeleteOutline fontSize="small" />
              </ListItemIcon>
              <ListItemText>Eliminar</ListItemText>
            </MenuItem>
          </RowActionsMenu>
        </Box>
      )}
    </Stateful>
  ),
};
