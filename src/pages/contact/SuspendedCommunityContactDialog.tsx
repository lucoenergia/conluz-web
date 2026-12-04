import type { FC } from "react";
import { Box, CircularProgress, Typography } from "@mui/material";
import { useGetCommunityContact } from "../../api/communities/communities";
import type { CommunityReferenceResponse } from "../../api/models";
import { CommunityScopeHeader } from "../../components/CommunityScopeHeader";
import { ContactChannelList } from "../../components/ContactChannelList";
import { LoadErrorAlert } from "../../components/LoadErrorAlert";
import { AppModal } from "../../components/Modals/AppModal";
import { colors } from "../../theme/tokens";
import { ContactInstruction } from "./ContactInstruction";
import { OperatorContact } from "./OperatorContact";
import { useOperatorContact } from "./useOperatorContact";

interface SuspendedCommunityContactDialogProps {
  /** The community that suspended the caller, as the current user lists it. */
  community: CommunityReferenceResponse;
  onClose: () => void;
}

/**
 * The contact of a community that suspended the caller, read-only (UI-ENT-008,
 * #480). It is the one thing of that community a suspended holder may still
 * read (lucoenergia/conluz CTC-001), so it is read with that community's id
 * and never makes it active. With no channels it says what the contact page
 * says to a member (UI-CTU-003): ask whoever manages the community, and the
 * operator below when one is configured.
 *
 * Nothing here is written, so the overlay is never dirty and never in flight.
 */
export const SuspendedCommunityContactDialog: FC<SuspendedCommunityContactDialogProps> = ({ community, onClose }) => {
  const { data, isPending, error, refetch } = useGetCommunityContact(community.id);
  const noChannels = data?.channels.length === 0;
  const operator = useOperatorContact(noChannels);

  let content;
  if (isPending) {
    content = (
      <Box sx={{ display: "flex", justifyContent: "center", py: 2 }}>
        <CircularProgress aria-label="Cargando el contacto de la comunidad" />
      </Box>
    );
  } else if (error) {
    content = (
      <LoadErrorAlert message="No se pudo cargar el contacto de la comunidad." onRetry={() => void refetch()} />
    );
  } else if (noChannels) {
    content = (
      <Box sx={{ display: "flex", flexDirection: "column", gap: 3 }}>
        <ContactInstruction />
        {operator && <OperatorContact contact={operator} />}
      </Box>
    );
  } else {
    content = <ContactChannelList channels={data.channels} />;
  }

  return (
    <AppModal isOpen onClose={onClose} title="Contacto" scopeHeader={<CommunityScopeHeader name={community.name} />}>
      <Typography variant="body2" sx={{ color: colors.text.subtle }}>
        Cómo contactar con quien gestiona la comunidad.
      </Typography>
      {content}
    </AppModal>
  );
};
