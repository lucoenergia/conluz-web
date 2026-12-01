import type { Decorator, Meta, StoryObj } from "@storybook/react-vite";
import { ListItemIcon, ListItemText, Paper } from "@mui/material";
import { Icons } from "../../design-system/primitives";
import { MenuLinkItem } from "./MenuLinkItem";

/** The menu's paper, as the profile menu and the side menu hold their links. */
const menuPaper: Decorator = (Story) => (
  <Paper sx={{ maxWidth: 280, py: 1, "& a": { textDecoration: "none", color: "inherit" } }}>
    <Story />
  </Paper>
);

const meta = {
  title: "Navigation/MenuLinkItem",
  component: MenuLinkItem,
  decorators: [menuPaper],
  args: { to: "/profile", children: "Mi perfil" },
} satisfies Meta<typeof MenuLinkItem>;

export default meta;
type Story = StoryObj<typeof meta>;

export const ProfileLinks: Story = {
  tags: ["design-sync"],
  render: () => (
    <>
      <MenuLinkItem to="/profile">
        <ListItemIcon>
          <Icons.PersonOutline fontSize="small" />
        </ListItemIcon>
        <ListItemText>Mi perfil</ListItemText>
      </MenuLinkItem>
      <MenuLinkItem to="/change-password" selected>
        <ListItemIcon>
          <Icons.LockReset fontSize="small" />
        </ListItemIcon>
        <ListItemText>Cambiar contraseña</ListItemText>
      </MenuLinkItem>
      <MenuLinkItem to="/contact">
        <ListItemIcon>
          <Icons.SupportAgentRounded fontSize="small" />
        </ListItemIcon>
        <ListItemText>Contacto</ListItemText>
      </MenuLinkItem>
    </>
  ),
};

export const TextOnly: Story = {
  tags: ["design-sync"],
  render: () => (
    <>
      <MenuLinkItem to="/supply-points">Puntos de suministro</MenuLinkItem>
      <MenuLinkItem to="/production">Producción</MenuLinkItem>
    </>
  ),
};
