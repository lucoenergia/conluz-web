import type { Meta, StoryObj } from "@storybook/react-vite";
import { Box } from "@mui/material";
import { Icons } from "../../design-system/primitives";
import type { MenuItem, MenuSection } from "../../utils/constants";
import { CommunityScopeHeader } from "../CommunityScopeHeader/CommunityScopeHeader";
import { SideMenu } from "./SideMenu";

const always: MenuItem["requires"] = { scope: "always" };

const sections: MenuSection[] = [
  {
    id: "community",
    title: "Comunidad",
    items: [
      { to: "/", id: "home", icon: Icons.HomeRounded, label: "Inicio", requires: always },
      { to: "/historical-analysis", id: "historical-analysis", icon: Icons.InsightsRounded, label: "Mi consumo y ahorro", requires: always },
      { to: "/production", id: "production", icon: Icons.SolarPowerRounded, label: "Producción", requires: always },
      { to: "/supply-points", id: "supply-points", icon: Icons.ElectricBoltRounded, label: "Puntos de suministro", requires: always },
      { to: "/members", id: "members", icon: Icons.PeopleRounded, label: "Miembros", requires: always },
      { to: "/integrations", id: "integrations", icon: Icons.ExtensionRounded, label: "Integraciones", requires: always },
    ],
  },
  {
    id: "platform",
    title: "Plataforma",
    items: [
      { to: "/communities", id: "communities", icon: Icons.BusinessRounded, label: "Comunidades", requires: always },
      {
        to: "/platform-admins",
        id: "platform-admins",
        icon: Icons.AdminPanelSettingsRounded,
        label: "Administradores de plataforma",
        requires: always,
      },
    ],
  },
];

const contactItem: MenuItem = { to: "/community/contact", id: "contact", icon: Icons.SupportAgentRounded, label: "Contacto", requires: always };

const scopeHeader = (name: string) => (
  <Box sx={{ px: 3, pt: 2 }}>
    <CommunityScopeHeader name={name} />
  </Box>
);

const meta = {
  title: "Navigation/SideMenu",
  component: SideMenu,
  // The drawer paper is position:fixed; a transformed frame becomes its containing block so it
  // renders in place at a sidebar's real height.
  decorators: [
    (Story) => (
      <Box sx={{ position: "relative", transform: "translateZ(0)", width: 260, height: 760, bgcolor: "background.default" }}>
        <Story />
      </Box>
    ),
  ],
  args: { isMenuOpened: true, onMenuClose: () => {}, sections, contactItem },
} satisfies Meta<typeof SideMenu>;

export default meta;
type Story = StoryObj<typeof meta>;

export const CommunityAdmin: Story = {
  tags: ["design-sync"],
  args: { header: scopeHeader("Comunitat Energètica de Torrent") },
};

export const CommunityMember: Story = {
  tags: ["design-sync"],
  args: {
    sections: [{ ...sections[0], items: sections[0].items.slice(0, 3) }],
    header: scopeHeader("Sol de l'Horta"),
  },
};
