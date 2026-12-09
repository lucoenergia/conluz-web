import { radii, shadows, alphas, fontSizes, colors } from "../theme/tokens";
import { sxStyles } from "../theme/sx";
import { useState, useEffect, type FC } from "react";
import { Box, Button, TextField, Typography, Paper, Avatar, CircularProgress, Chip, Snackbar, Divider } from "@mui/material";
import PersonIcon from "@mui/icons-material/Person";
import BadgeIcon from "@mui/icons-material/Badge";
import AdminPanelSettingsIcon from "@mui/icons-material/AdminPanelSettings";
import { BreadCrumb } from "../components/Breadcrumb";
import { useGetCurrentUser } from "../api/users/users";
import { useErrorDispatch } from "../context/error.context";
import { getFirstApiErrorMessage } from "../errors/apiErrorCatalogue";
import { useProfileActions } from "../hooks/actions";
import { useActiveCommunityRoleLabel } from "../hooks/permissions";
import { isValidEmail } from "../utils/email";
import { Notice } from "../components/Notice";
import { ActionStatus } from "../components/ActionStatus";
import { AddressField } from "../components/AddressField";
import { ReadOnlyField } from "../components/ReadOnlyField";
import { DeregisterDialog } from "./DeregisterDialog";

const PROFILE_SAVED_MESSAGE = "Perfil actualizado correctamente";
const PROFILE_SAVE_FAILED_MESSAGE = "Error al actualizar el perfil. Por favor, inténtalo de nuevo.";

export const ProfilePage: FC = () => {
  const { data: currentUser, isLoading, error } = useGetCurrentUser();
  const { actions } = useProfileActions();
  const errorDispatch = useErrorDispatch();
  const roleLabel = useActiveCommunityRoleLabel();
  // Accounts created by member registration have no global number: the member
  // number lives on each community's member record (lucoenergia/conluz#392).
  // No number means no chip, rather than "Nº 0"; a real 0 still shows.
  const hasMemberNumber = currentUser?.number != null;

  // Only what PUT /users/profile accepts. Name, DNI and member number identify
  // the member to the community and to the distributor, so they are changed
  // administratively, on the community's member record, and are shown here
  // read-only.
  const [formData, setFormData] = useState({
    email: "",
    address: "",
    phone: "",
  });

  const [successMessage, setSuccessMessage] = useState(false);
  const [deregisterOpen, setDeregisterOpen] = useState(false);

  useEffect(() => {
    if (currentUser) {
      setFormData({
        email: currentUser.email || "",
        address: currentUser.address || "",
        phone: currentUser.phoneNumber || "",
      });
    }
  }, [currentUser]);

  const [formErrors, setFormErrors] = useState({
    email: false,
    address: false,
    phone: false,
  });

  const changeValue = (field: string) => (value: string) => {
    setFormData({ ...formData, [field]: value });
    if (formErrors[field as keyof typeof formErrors]) {
      setFormErrors({ ...formErrors, [field]: false });
    }
  };

  const handleChange = (field: string) => (event: React.ChangeEvent<HTMLInputElement>) => {
    changeValue(field)(event.target.value);
  };

  // The email is optional (lucoenergia/conluz#389): an empty field is valid,
  // and only a value that is there has to look like an email.
  const validateForm = (): boolean => {
    const email = formData.email.trim();
    const newErrors = {
      email: email !== "" && !isValidEmail(email),
      address: false,
      phone: false,
    };
    setFormErrors(newErrors);
    return !newErrors.email;
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!validateForm()) return;

    // Omitting a field is how the endpoint clears it, which is what an emptied
    // field means -- the email included, which then leaves the account without
    // one. The action refreshes the signed-in user itself, so there is nothing
    // to refetch here.
    const outcome = await actions.save.run({
      email: formData.email.trim() || undefined,
      address: formData.address || undefined,
      phoneNumber: formData.phone || undefined,
    });

    if (outcome.ok) {
      setSuccessMessage(true);
    } else {
      // Worded by its code when the catalogue has it (UI-ERR-001), else the
      // server's message (UI-ERR-003); without an error detail, this page's own.
      errorDispatch(getFirstApiErrorMessage(outcome.error, PROFILE_SAVE_FAILED_MESSAGE));
    }
  };

  const handleCloseSuccessMessage = () => { setSuccessMessage(false); };

  return (
    <Box sx={[sxStyles.pageRoot, { overflow: "hidden" }]}>
      <Box sx={sxStyles.pageContainerFull}>
        <BreadCrumb
          steps={[
            { label: "Inicio", href: "/" },
            { label: "Mi perfil", href: "#" },
          ]}
        />
      </Box>

      <Paper
        elevation={0}
        sx={(theme) => ({
          p: { xs: 2, sm: 3 },
          borderRadius: { xs: 0, sm: radii.large },
          background: theme.palette.primary.main,
          color: "white",
          mx: { xs: 0, sm: 0 },
          width: { xs: "100%", sm: "auto" },
          // Padding inside the phone width; at sm the width is auto (#211).
          boxSizing: "border-box",
        })}
      >
        <Box sx={sxStyles.flexRowCenter}>
          <Avatar sx={{ bgcolor: alphas.white.soft, width: 56, height: 56 }}>
            <PersonIcon sx={{ fontSize: 32 }} />
          </Avatar>
          <Box>
            <Typography variant="h4" component="h1">Mi perfil</Typography>
            <Typography variant="body1" sx={{ opacity: 0.9 }}>Gestiona tu información personal</Typography>
          </Box>
        </Box>
      </Paper>

      <Box sx={sxStyles.pageContainerFull}>
        <Paper
          elevation={0}
          // The padding sits inside the phone width; from sm the panel keeps its
          // desktop size (#211).
          sx={[
            sxStyles.softPanel,
            { width: "100%", maxWidth: 800, margin: "0 auto", boxSizing: { xs: "border-box", sm: "content-box" } },
          ]}
        >
          {isLoading && (
            <Box sx={{ display: "flex", justifyContent: "center", p: 4 }}>
              <CircularProgress sx={(theme) => ({ color: theme.palette.primary.main })} />
            </Box>
          )}

          {error && (
            <Typography sx={{ color: "error.main", textAlign: "center", p: 2 }}>
              Error al cargar los datos del usuario
            </Typography>
          )}

          {!isLoading && !error && (
            <Box component="form" onSubmit={handleSubmit} noValidate sx={sxStyles.flexColumnGap3}>
              {(hasMemberNumber || roleLabel) && (
                <Box sx={{ display: "flex", gap: 2, flexWrap: "wrap", alignItems: "center" }}>
                  {hasMemberNumber && (
                    <Chip
                      icon={<BadgeIcon />}
                      label={`Nº ${currentUser.number}`}
                      // "Nº 7" alone reads as "ene, siete": an image role
                      // lets the whole chip be read by its name instead.
                      role="img"
                      aria-label={`Número de miembro ${currentUser.number}`}
                      sx={(theme) => ({
                        fontSize: fontSizes.md,
                        fontWeight: 600,
                        backgroundColor: theme.palette.primary.main,
                        color: "white",
                        px: 1,
                        py: 2.5,
                        "& .MuiChip-icon": { color: "white" },
                      })}
                    />
                  )}
                  {roleLabel && (
                    <Chip
                      icon={<AdminPanelSettingsIcon />}
                      label={roleLabel}
                      sx={{
                        fontSize: fontSizes.md,
                        fontWeight: 600,
                        backgroundColor: colors.success.main,
                        color: "white",
                        px: 1,
                        py: 2.5,
                        "& .MuiChip-icon": { color: "white" },
                      }}
                    />
                  )}
                </Box>
              )}

              <ReadOnlyField label="Nombre completo" value={currentUser?.fullName ?? ""} />
              <ReadOnlyField label="DNI/NIF" value={currentUser?.personalId ?? ""} />
              <Typography variant="body2" sx={{ color: colors.text.subtle, mt: -1 }}>
                Nombre, DNI y número de miembro te identifican ante la comunidad y la distribuidora.
                Para cambiarlos, contacta con la administración de tu comunidad.
              </Typography>

              <TextField label="Email" error={formErrors.email} helperText={formErrors.email ? "Introduce un email válido" : ""} type="email" value={formData.email} onChange={handleChange("email")} fullWidth variant="outlined" />
              <AddressField label="Dirección" value={formData.address} onValueChange={changeValue("address")} />
              <TextField label="Número de teléfono" value={formData.phone} onChange={handleChange("phone")} fullWidth variant="outlined" />

              <Box sx={{ display: "flex", gap: 2, justifyContent: "flex-end", mt: 2 }}>
                <Button
                  type="submit"
                  variant="contained"
                  disabled={actions.save.isPending}
                  sx={{
                    fontSize: fontSizes.lg,
                    fontWeight: 600,
                    boxShadow: shadows.medium,
                    px: 4,
                    "&:hover": { boxShadow: shadows.strong },
                  }}
                >
                  Guardar cambios
                </Button>
              </Box>
            </Box>
          )}

          {/* Last, apart from the profile's own fields: leaving the platform is
              not an edit of them (UI-PRF-005). */}
          {!isLoading && !error && (
            <>
              <Divider sx={{ my: 3 }} />
              <Box sx={{ display: "flex", justifyContent: "flex-start" }}>
                <Button variant="outlined" color="error" onClick={() => setDeregisterOpen(true)}>
                  Darme de baja de la plataforma
                </Button>
              </Box>
            </>
          )}
        </Paper>
      </Box>

      {/* Mounted on open, so each opening starts with an empty password. */}
      {deregisterOpen && <DeregisterDialog onClose={() => setDeregisterOpen(false)} />}

      {/* In place before the save, so its confirmation is announced; the toast is read in place. */}
      <ActionStatus message={successMessage ? PROFILE_SAVED_MESSAGE : ""} />
      <Snackbar open={successMessage} autoHideDuration={4000} onClose={handleCloseSuccessMessage} anchorOrigin={{ vertical: "bottom", horizontal: "center" }}>
        <Notice onClose={handleCloseSuccessMessage} severity="success" sx={{ width: "100%", borderRadius: radii.default }}>
          {PROFILE_SAVED_MESSAGE}
        </Notice>
      </Snackbar>
    </Box>
  );
};
