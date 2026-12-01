import type { Meta, StoryObj } from "@storybook/react-vite";
import { Paper, Typography } from "@mui/material";
import { colors } from "../../theme/tokens";
import { CommunityScopeHeader } from "./CommunityScopeHeader";

const meta = {
  title: "Navigation/CommunityScopeHeader",
  component: CommunityScopeHeader,
  args: { name: "Comunitat Energètica de Torrent" },
} satisfies Meta<typeof CommunityScopeHeader>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { tags: ["design-sync"] };

export const OnBrandBanner: Story = {
  tags: ["design-sync"],
  args: { tone: "onBrand" },
  render: (args) => (
    <Paper sx={{ p: 3, bgcolor: "primary.main", color: colors.brand.contrastText, maxWidth: 560 }}>
      <CommunityScopeHeader {...args} />
      <Typography variant="h5" component="h1">
        Crear planta en Comunitat Energètica de Torrent
      </Typography>
      <Typography variant="body1" sx={{ opacity: 0.9 }}>
        Registra una nueva planta de producción en la comunidad energética
      </Typography>
    </Paper>
  ),
};

export const InADialogHeader: Story = {
  tags: ["design-sync"],
  args: { name: "Sol de l'Horta" },
  render: (args) => (
    <Paper sx={{ p: 3, maxWidth: 480 }}>
      <CommunityScopeHeader {...args} />
      <Typography variant="h6">Añadir miembro</Typography>
      <Typography variant="body2" sx={{ color: colors.text.subtle }}>
        El nuevo miembro tendrá acceso a los datos de esta comunidad.
      </Typography>
    </Paper>
  ),
};

export const Loading: Story = { tags: ["design-sync"], args: { name: undefined } };
