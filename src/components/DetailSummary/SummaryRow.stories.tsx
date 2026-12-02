import type { Meta, StoryObj } from "@storybook/react-vite";
import { Icons } from "../../design-system/icons";
import { DetailSummary } from "./DetailSummary";
import { SummaryRow } from "./SummaryRow";

const meta = {
  title: "Supplies and plants/SummaryRow",
  component: SummaryRow,
  // A row renders inside a DetailSummary, whose list it belongs to.
  decorators: [
    (Story, { args }) => (
      <DetailSummary label={args.target.startsWith("plant-") ? "En esta planta" : "En este punto"}>
        <Story />
      </DetailSummary>
    ),
  ],
} satisfies Meta<typeof SummaryRow>;

export default meta;
type Story = StoryObj<typeof meta>;

export const WithStatus: Story = {
  tags: ["design-sync"],
  args: { label: "Integración Huawei", icon: Icons.PowerRounded, status: { text: "Activa", tone: "positive" }, target: "plant-integrations" },
};

export const NeutralStatus: Story = {
  tags: ["design-sync"],
  args: {
    label: "Acuerdos de reparto",
    icon: Icons.HandshakeOutlined,
    status: { text: "Sin acuerdos vigentes", tone: "neutral" },
    target: "plant-agreements",
  },
};

export const WithDescription: Story = {
  tags: ["design-sync"],
  args: {
    label: "Curva horaria",
    description: "Descarga en CSV los datos horarios de Datadis de un mes",
    icon: Icons.ShowChartRounded,
    target: "supply-hourly-curve",
  },
};
