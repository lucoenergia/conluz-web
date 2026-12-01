import type { Meta, StoryObj } from "@storybook/react-vite";
import { Icons } from "../../design-system/primitives";
import { BreadCrumb } from "./BreadCrumb";

const meta = {
  title: "Navigation/BreadCrumb",
  component: BreadCrumb,
} satisfies Meta<typeof BreadCrumb>;

export default meta;
type Story = StoryObj<typeof meta>;

export const SupplyDetail: Story = {
  tags: ["design-sync"],
  args: {
    steps: [
      { label: "Inicio", href: "/" },
      { label: "Puntos de suministro", href: "/supply-points" },
      { label: "Casa de Lucía", href: "#" },
    ],
  },
};

export const TwoSteps: Story = {
  tags: ["design-sync"],
  args: {
    steps: [
      { label: "Inicio", href: "/" },
      { label: "Miembros", href: "/members" },
    ],
  },
};

export const DeepTrail: Story = {
  tags: ["design-sync"],
  args: {
    steps: [
      { label: "Inicio", href: "/" },
      { label: "Producción", href: "/production" },
      { label: "Planta Polideportivo Torrent", href: "/production/plants/1" },
      { label: "Reparto 2026", href: "#" },
    ],
  },
};

export const CustomIcon: Story = {
  tags: ["design-sync"],
  args: {
    steps: [
      { label: "Inicio", href: "/" },
      { label: "Contacto", href: "/contact", icon: <Icons.SupportAgentRounded sx={{ fontSize: 20, mr: 0.5 }} /> },
    ],
  },
};
