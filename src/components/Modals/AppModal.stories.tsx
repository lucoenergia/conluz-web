import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button, TextField, Typography } from "@mui/material";
import { BENIMACLET_COMMUNITY } from "../../design-system/fixtures/communities";
import { Icons } from "../../design-system/primitives";
import { alphas } from "../../theme/tokens";
import { CommunityScopeHeader } from "../CommunityScopeHeader/CommunityScopeHeader";
import { AppModal } from "./AppModal";

const meta = {
  title: "Dialogs/AppModal",
  component: AppModal,
  args: { isOpen: true, onClose: () => {}, children: null },
} satisfies Meta<typeof AppModal>;

export default meta;
type Story = StoryObj<typeof meta>;

export const WithActions: Story = {
  tags: ["design-sync"],
  args: {
    title: `Nuevo acuerdo de reparto en ${BENIMACLET_COMMUNITY.name}`,
    scopeHeader: <CommunityScopeHeader name={BENIMACLET_COMMUNITY.name} />,
    icon: <Icons.HandshakeOutlined sx={{ fontSize: 28, color: "primary.main" }} />,
    iconBg: alphas.info.light,
    actions: (
      <>
        <Button variant="outlined">Cancelar</Button>
        <Button variant="contained">Crear borrador</Button>
      </>
    ),
    children: (
      <>
        <Typography variant="body2" sx={{ color: "text.secondary", mb: 2 }}>
          Se creará para <strong>Planta Polideportivo</strong> en estado <strong>Borrador</strong>. Desde ahí podrás adjuntar el
          fichero TXT de coeficientes o introducirlos a mano.
        </Typography>
        <TextField label="Nombre del acuerdo" defaultValue="Reparto 2026 · Planta Polideportivo" size="small" fullWidth />
      </>
    ),
  },
};

export const Centered: Story = {
  tags: ["design-sync"],
  args: {
    centered: true,
    label: "Coeficientes importados",
    icon: <Icons.CheckCircle sx={{ fontSize: 40, color: "success.main" }} />,
    iconBg: alphas.success.light,
    children: (
      <>
        <Typography sx={{ color: "secondary.main", mb: 3 }}>Los coeficientes se han importado correctamente.</Typography>
        <Button variant="contained">Aceptar</Button>
      </>
    ),
  },
};

// A dialog that offers its own "Cerrar" shows no close icon of the same name.
export const OwnCerrar: Story = {
  tags: ["design-sync"],
  args: {
    title: `Importar miembros en ${BENIMACLET_COMMUNITY.name}`,
    scopeHeader: <CommunityScopeHeader name={BENIMACLET_COMMUNITY.name} />,
    hideCloseIcon: true,
    actions: (
      <>
        <Button>Importar otro archivo</Button>
        <Button variant="contained">Cerrar</Button>
      </>
    ),
    children: (
      <Typography variant="body2" sx={{ color: "text.secondary" }}>
        Se han registrado 12 miembros. Todavía no se ha enviado ninguna invitación.
      </Typography>
    ),
  },
};
