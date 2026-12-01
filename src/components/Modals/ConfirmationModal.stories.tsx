import type { Meta, StoryObj } from "@storybook/react-vite";
import { Typography } from "@mui/material";
import { BENIMACLET_COMMUNITY } from "../../design-system/fixtures/communities";
import { CommunityScopeHeader } from "../CommunityScopeHeader/CommunityScopeHeader";
import { ConfirmationModal } from "./ConfirmationModal";

const meta = {
  title: "Dialogs/ConfirmationModal",
  component: ConfirmationModal,
  args: {
    isOpen: true,
    onCancel: () => {},
    onConfirm: () => {},
    confirmLabel: "Guardar",
    confirmColor: "primary",
    title: `Guardar integración en ${BENIMACLET_COMMUNITY.name}`,
    scopeHeader: <CommunityScopeHeader name={BENIMACLET_COMMUNITY.name} />,
    children: (
      <Typography sx={{ color: "text.secondary", lineHeight: 1.6 }}>
        La configuración de <strong>Datadis</strong> se guardará en <strong>{BENIMACLET_COMMUNITY.name}</strong> y
        sustituirá la que tenga ahora esta comunidad.
      </Typography>
    ),
  },
} satisfies Meta<typeof ConfirmationModal>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Open: Story = { tags: ["design-sync"] };

export const Pending: Story = {
  tags: ["design-sync"],
  args: { confirmDisabled: true, confirmPending: true, inFlight: true },
};
