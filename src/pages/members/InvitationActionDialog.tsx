import type { FC } from "react";
import { Typography } from "@mui/material";
import type { Action, MembershipWriteResult } from "../../hooks/actions";
import { CommunityScopeHeader } from "../../components/CommunityScopeHeader";
import { communityLabel } from "../../hooks/useActiveCommunityName";
import { Notice } from "../../components/Notice";
import { ConfirmationModal } from "../../components/Modals/ConfirmationModal";

export type InvitationWriteKind = "invite" | "resend" | "revoke";

interface WriteCopy {
  title: string;
  question: string;
  consequence: (community: string, contactEmail: string | null) => string;
  confirm: string;
  pending: string;
}

const COPY: Record<InvitationWriteKind, WriteCopy> = {
  invite: {
    title: "Enviar invitación en",
    question: "¿Enviar una invitación a ",
    consequence: (community) =>
      `Le llegará un email a su dirección de contacto con un enlace para unirse a ${community}.`,
    confirm: "Invitar",
    pending: "Enviando...",
  },
  resend: {
    title: "Reenviar invitación en",
    question: "¿Reenviar la invitación a ",
    consequence: () =>
      "Le llegará un enlace nuevo a su email de contacto, y el anterior dejará de funcionar.",
    confirm: "Reenviar",
    pending: "Enviando...",
  },
  revoke: {
    title: "Revocar enlace en",
    question: "¿Revocar el enlace de invitación de ",
    consequence: () =>
      "El enlace que le enviaste dejará de funcionar. Seguirá pendiente, y podrás reenviarle la invitación cuando quieras.",
    confirm: "Revocar enlace",
    pending: "Revocando...",
  },
};

/**
 * The same writes on a member who closed their own access to the platform
 * (#483): each says they are still a member, and that the email invites them
 * back rather than to join (MEM-009).
 */
const ACCESS_CLOSED_COPY: Record<InvitationWriteKind, WriteCopy> = {
  invite: {
    title: "Invitar a volver en",
    question: "¿Invitar a volver a ",
    consequence: (community, contactEmail) =>
      `Se enviará a ${contactEmail ?? "su email de contacto"} una invitación para volver a entrar en Conluz. Sigue siendo miembro de ${community} y conserva sus datos.`,
    confirm: "Invitar a volver",
    pending: "Enviando...",
  },
  resend: {
    ...COPY.resend,
    consequence: (community) =>
      `Le llegará un enlace nuevo a su email de contacto para volver a entrar en Conluz, y el anterior dejará de funcionar. Sigue siendo miembro de ${community} y conserva sus datos.`,
  },
  revoke: {
    ...COPY.revoke,
    consequence: (community) =>
      `El enlace que le enviaste dejará de funcionar. Sigue siendo miembro de ${community}, y podrás invitarle a volver cuando quieras.`,
  },
};

interface InvitationActionDialogProps {
  kind: InvitationWriteKind;
  memberName: string;
  /** Whether the member closed their own access to the platform (#483), which picks the copy. */
  accessClosed?: boolean;
  /** The member record's contact email, which the invitation back names. */
  contactEmail?: string | null;
  communityName: string | undefined;
  /**
   * The action itself: the dialog is mounted only while the row grants it in
   * its current state. A member's or a community admin's (#276): the dialog
   * reads only whether it was refused.
   */
  action: Action<[], MembershipWriteResult<unknown>>;
  onClose: () => void;
  /** Called with the refusal, after the dialog has closed. */
  onRefused: (error: unknown) => void;
}

/**
 * The confirmation for the three invitation writes on a roster row (#275),
 * and for the two on a community admin's row (#276).
 * Every one emails the member or stops a link from working, so none is sent on
 * a single click of the menu item.
 */
export const InvitationActionDialog: FC<InvitationActionDialogProps> = ({
  kind,
  memberName,
  accessClosed = false,
  contactEmail = null,
  communityName,
  action,
  onClose,
  onRefused,
}) => {
  const community = communityLabel(communityName);
  const copy = (accessClosed ? ACCESS_CLOSED_COPY : COPY)[kind];

  const handleConfirm = async () => {
    const result = await action.run();
    onClose();
    if ("error" in result) onRefused(result.error);
  };

  return (
    <ConfirmationModal
      isOpen
      onCancel={onClose}
      onConfirm={handleConfirm}
      confirmLabel={action.isPending ? copy.pending : copy.confirm}
      confirmColor={kind === "revoke" ? "error" : "primary"}
      confirmDisabled={action.isPending}
      inFlight={action.isPending}
      title={`${copy.title} ${community}`}
      scopeHeader={<CommunityScopeHeader name={communityName} />}
    >
      <Typography variant="body2">
        {copy.question}
        <strong>{memberName}</strong>?
      </Typography>
      <Notice severity="info">{copy.consequence(community, contactEmail)}</Notice>
    </ConfirmationModal>
  );
};
