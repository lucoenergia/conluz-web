import { useState, type FC } from "react";
import { Link as RouterLink } from "react-router";
import { Box, Button, Link, Typography } from "@mui/material";
import type { CommunityReferenceResponse } from "../../api/models";
import { Notice } from "../../components/Notice";
import { useLoggedUser } from "../../context/logged-user.context";
import { useOverlayOpener } from "../../hooks/useOverlayOpener";
import { sxStyles } from "../../theme/sx";
import { colors } from "../../theme/tokens";
import { SuspendedCommunityContactDialog } from "../contact/SuspendedCommunityContactDialog";
import { VIEW_CONTACT, suspendedAccessText, viewContactLabel } from "../contact/suspendedMembership";

export const NoCommunityPage: FC = () => {
  // The communities that suspended the caller (lucoenergia/conluz#667): each
  // says so, and whom to ask, instead of "no community" (UI-ENT-008).
  const suspended = useLoggedUser()?.suspendedMemberships ?? [];
  const [contactCommunity, setContactCommunity] = useState<CommunityReferenceResponse | null>(null);
  const overlayOpener = useOverlayOpener(contactCommunity !== null);

  return (
    <Box sx={sxStyles.pageRoot}>
      <Box sx={sxStyles.pageContainer}>
        <Typography variant="h4" component="h1" gutterBottom sx={{ color: colors.text.primary }}>
          Sin comunidad asignada
        </Typography>
        {suspended.length === 0 ? (
          <Typography sx={{ color: colors.text.subtle }}>
            Tu cuenta no pertenece a ninguna comunidad energética. Contacta con un administrador para solicitar acceso.
          </Typography>
        ) : (
          <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
            {suspended.map(({ community }) => (
              <Notice
                key={community.id}
                severity="info"
                // Below sm the action sits under the text, aligned with it, rather
                // than squeezing it: a grid puts the action in the message's column.
                sx={{
                  display: { xs: "grid", sm: "flex" },
                  gridTemplateColumns: "auto 1fr",
                  "& .MuiAlert-action": { gridColumn: 2, ml: { xs: 0, sm: "auto" }, pl: { xs: 0, sm: 2 }, pt: { xs: 0, sm: 0.5 } },
                }}
                action={
                  <Button
                    color="inherit"
                    size="small"
                    aria-label={viewContactLabel(community.name)}
                    onClick={() => {
                      overlayOpener.record();
                      setContactCommunity(community);
                    }}
                  >
                    {VIEW_CONTACT}
                  </Button>
                }
              >
                {suspendedAccessText(community.name)}
              </Notice>
            ))}
          </Box>
        )}
        <Link component={RouterLink} to="/community/contact" underline="hover" sx={{ display: "inline-block", mt: 2, fontWeight: 600 }}>
          Cómo pedir ayuda
        </Link>
      </Box>

      {contactCommunity && (
        <SuspendedCommunityContactDialog community={contactCommunity} onClose={() => setContactCommunity(null)} />
      )}
    </Box>
  );
};
