import type { Meta, StoryObj } from "@storybook/react-vite";
import { TORRENT_COMMUNITY } from "../../design-system/fixtures/communities";
import { TORRENT_HOME_SUPPLY } from "../../design-system/fixtures/supplies";
import { SupplyStatusOverlay } from "./SupplyStatusOverlay";

const meta = {
  title: "Dialogs/SupplyStatusOverlay",
  component: SupplyStatusOverlay,
  args: {
    title: "Dar de baja el punto de suministro",
    communityName: TORRENT_COMMUNITY.name,
    supplyLabel: `${TORRENT_HOME_SUPPLY.name} · ${TORRENT_HOME_SUPPLY.code}`,
    dateLabel: "Fecha de baja (primer día fuera de la comunidad)",
    date: "2026-07-01",
    onDateChange: () => {},
    consequences: [
      "Desde esa fecha, el punto deja de contar en las cifras del miembro y de la comunidad. Hasta ese día sigue contando, también en el ahorro y la amortización.",
      "No se borra ningún dato, y puedes reactivarlo cuando quieras.",
      "Si el punto tiene un coeficiente mayor que 0 en un acuerdo de reparto, primero hay que sacarlo del reparto con un nuevo acuerdo.",
    ],
    submitLabel: "Dar de baja",
    submittingLabel: "Dando de baja...",
    sending: false,
    canSubmit: true,
    dirty: false,
    onSubmit: (event) => event.preventDefault(),
    onClose: () => {},
  },
} satisfies Meta<typeof SupplyStatusOverlay>;

export default meta;
type Story = StoryObj<typeof meta>;

/** "Dar de baja": the date defaults to today in Madrid, with the three consequences. */
export const DarDeBaja: Story = { tags: ["design-sync"] };

/** "Reactivar": one consequence, as plain text. */
export const Reactivar: Story = {
  tags: ["design-sync"],
  args: {
    title: "Reactivar el punto de suministro",
    dateLabel: "Fecha de reactivación",
    consequences: ["Desde esa fecha, el punto vuelve a contar en las cifras. El tiempo que estuvo de baja sigue sin contar."],
    submitLabel: "Reactivar",
    submittingLabel: "Reactivando...",
  },
};

/** The correction of the date of the baja, starting from the date it corrects. */
export const CorregirFecha: Story = {
  tags: ["design-sync"],
  args: {
    title: "Corregir la fecha de baja",
    date: "2026-02-10",
    consequences: ["Solo se puede corregir el último cambio de estado del punto. Las cifras se recalculan con la nueva fecha."],
    submitLabel: "Corregir fecha",
    submittingLabel: "Corrigiendo...",
  },
};

/** A refused date is said on the field, and the submit waits for another. */
export const DateRefused: Story = {
  tags: ["design-sync"],
  args: {
    dateError: "La fecha no puede ser anterior a la del cambio de estado anterior del punto.",
    dirty: true,
  },
};

/** A refusal that names no input sits above the submit, and the overlay stays open. */
export const OverlapRefused: Story = {
  tags: ["design-sync"],
  args: {
    refusal:
      "El punto tiene un coeficiente mayor que 0 en un acuerdo de reparto desde el 01/01/2025, sin fecha de fin. Sácalo del reparto con un nuevo acuerdo, o elige una fecha posterior al fin de ese coeficiente.",
  },
};

/** In flight: the field is read-only, "Cancelar" is disabled, and nothing closes the overlay. */
export const Sending: Story = { tags: ["design-sync"], args: { sending: true } };
