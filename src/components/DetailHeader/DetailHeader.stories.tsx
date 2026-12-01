import type { Decorator, Meta, StoryObj } from "@storybook/react-vite";
import { Box, Button, Chip, IconButton } from "@mui/material";
import { Icons } from "../../design-system/primitives";
import { TORRENT_HOME_SUPPLY } from "../../design-system/fixtures/supplies";
import { OpenedOnMount } from "../../design-system/storyHelpers";
import { colors } from "../../theme/tokens";
import { DetailHeader, type DetailFact, type DetailKeyFacts } from "./DetailHeader";

const activeChip = (
  <Chip label="Activo" color="success" size="small" sx={{ fontWeight: 600, color: "white", backgroundColor: colors.success.main }} />
);

const supplyFacts: DetailKeyFacts = [
  { label: "CUPS", value: TORRENT_HOME_SUPPLY.code, copyable: TORRENT_HOME_SUPPLY.code },
  { label: "Potencia contratada", shortLabel: "Potencia", value: "5,75 kW" },
  { label: "Coeficiente", value: "2,4500 %" },
];

const supplyDetails: DetailFact[] = [
  { label: "Titular", value: "Lucía Ferrer Puig" },
  { label: "Distribuidora", value: "i-DE Redes Eléctricas" },
  { label: "Alta en la comunidad", value: "12 mar 2025" },
  { label: "Tarifa", value: "2.0TD" },
  { label: "Notas", value: "Instalación de autoconsumo individual previa, sin batería.", wide: true },
];

const menu = (
  <IconButton aria-label={`Más acciones para ${TORRENT_HOME_SUPPLY.name}`}>
    <Icons.MoreVert />
  </IconButton>
);

/** A page's full width: the header spans its content column. */
const fullWidth: Decorator = (Story) => (
  <Box sx={{ width: "100%" }}>
    <Story />
  </Box>
);

const meta = {
  title: "Layout/DetailHeader",
  component: DetailHeader,
  args: {
    icon: <Icons.ElectricMeter />,
    title: TORRENT_HOME_SUPPLY.name,
    subtitle: TORRENT_HOME_SUPPLY.address,
    subtitleIcon: <Icons.LocationOn />,
    status: activeChip,
    keyFacts: supplyFacts,
    details: supplyDetails,
    menu,
  },
} satisfies Meta<typeof DetailHeader>;

export default meta;
type Story = StoryObj<typeof meta>;

export const SupplyDetail: Story = { tags: ["design-sync"], decorators: [fullWidth] };

// A control that leads to another view of the entity: beside the menu from sm,
// on a line of its own under the title on a phone.
export const WithActions: Story = {
  tags: ["design-sync"],
  decorators: [fullWidth],
  args: {
    actions: (
      <Button variant="outlined" size="small">
        Ver datos de hoy
      </Button>
    ),
  },
};

/** The details start hidden and have no prop to show them, so the story opens them once mounted. */
export const DetailsOpen: Story = {
  tags: ["design-sync"],
  render: (args) => (
    <OpenedOnMount selector="button[aria-expanded]" sx={{ width: "100%" }}>
      <DetailHeader {...args} />
    </OpenedOnMount>
  ),
};

export const ListPage: Story = {
  tags: ["design-sync"],
  decorators: [fullWidth],
  render: () => (
    <DetailHeader
      variant="list"
      icon={<Icons.ElectricMeter />}
      title="Puntos de suministro"
      subtitle="Gestiona los puntos de suministro de la comunidad energética"
      keyFacts={[
        { label: "Total", value: 128 },
        { label: "Activos", value: 121 },
        { label: "Inactivos", value: 7 },
      ]}
    />
  ),
};

export const Loading: Story = {
  tags: ["design-sync"],
  decorators: [fullWidth],
  render: () => (
    <DetailHeader
      icon={<Icons.SolarPower />}
      title="Planta Polideportivo"
      subtitle="Avenida del Mediterráneo 88, 46900 Torrent, Valencia"
      subtitleIcon={<Icons.LocationOn />}
      keyFacts={[{ label: "Potencia nominal", value: "45,6 kW" }]}
      isLoading
    />
  ),
};

/** Facts that are sentences wrap instead of being cut, on a phone-width card. */
export const WrappedFacts: Story = {
  tags: ["design-sync"],
  decorators: [
    (Story) => (
      <Box sx={{ width: 390 }}>
        <Story />
      </Box>
    ),
  ],
  render: () => (
    <DetailHeader
      icon={<Icons.SolarPower />}
      title="Reparto vecinos bloque A según Datadis"
      subtitle="Planta Solar Norte"
      keyFacts={[
        { label: "Fichero enviado", shortLabel: "Enviado", value: "10/02/2025" },
        { label: "Aplicación", value: "Entre el 26/02/2025 y el 04/03/2025" },
        { label: "Anomalías", value: "2" },
      ]}
      details={[{ label: "Producción no atribuida", value: "6,7 %" }]}
      wrapFactValues
    />
  ),
};
