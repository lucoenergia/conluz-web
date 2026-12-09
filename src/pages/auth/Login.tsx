import { useEffect, useState, type FC, type FormEvent } from "react";
import { alpha } from "@mui/material/styles";
import { radii, shadows, alphas, fontSizes, interactiveTransition, motion} from "../../theme/tokens";
import { sxStyles } from "../../theme/sx";
import {
  Box,
  Button,
  Checkbox,
  FormControlLabel,
  Link,
  TextField,
  Typography,
  Paper,
  Avatar,
  Alert,
} from "@mui/material";
import WavingHandOutlinedIcon from "@mui/icons-material/WavingHandOutlined";
import { Link as RouterLink, useNavigate } from "react-router";
import { PasswordInput } from "../../components/Forms/PasswordInput";
import { useSessionActions } from "../../hooks/actions";
import { useAuthDispatch } from "../../context/auth.context";
import {
  DEREGISTERED_MESSAGE,
  PASSWORD_CHANGED_MESSAGE,
  PASSWORD_RESET_MESSAGE,
  PLATFORM_INVITATION_ACCEPTED_LOGIN_MESSAGE,
  SESSION_EXPIRED_MESSAGE,
  clearInvitationAccepted,
  clearPasswordReset,
  clearPlatformInvitationAccepted,
  hasPasswordReset,
  invitationAcceptedLoginMessage,
  peekInvitationAccepted,
  peekPlatformInvitationAccepted,
  takeDeregistered,
  takePasswordChanged,
  takeSessionExpired,
} from "../../utils/session";
import { throttledMessage } from "../../errors/authErrors";
import { Notice } from "../../components/Notice";
import { ActionStatus } from "../../components/ActionStatus";

export const Login: FC = () => {
  const [loginError, setLoginError] = useState<string | null>(null);
  /**
   * Whether the user is here because their session expired rather than because
   * they asked to leave. Read once, during the first render, and cleared by the
   * read: this page is also the destination of a plain logout and of a first
   * visit, and neither should claim an expiry.
   */
  const [sessionExpired] = useState(takeSessionExpired);
  /** Same, for a session ended by a successful password change (#196). */
  const [passwordChanged] = useState(takePasswordChanged);
  /** Same, for a person who has just deregistered from the platform (#483). */
  const [deregistered] = useState(takeDeregistered);
  /**
   * Same, for a password reset from an emailed link (#233), but cleared only
   * once this page has committed: see `hasPasswordReset`.
   */
  const [passwordReset] = useState(hasPasswordReset);
  useEffect(clearPasswordReset, []);
  /**
   * Same, for an invitation that has just set this account's first password
   * (#274): the community the person now belongs to.
   */
  const [invitationCommunity] = useState(peekInvitationAccepted);
  useEffect(clearInvitationAccepted, []);
  /** Same, for a platform-admin invitation (#288). */
  const [platformInvitationAccepted] = useState(peekPlatformInvitationAccepted);
  useEffect(clearPlatformInvitationAccepted, []);
  const [formErrors, setFormErrors] = useState<{ id: boolean; password: boolean }>({
    id: false,
    password: false,
  });
  // Controlled, so a refused login can keep the username and clear only the
  // password. The password is sent exactly as typed: never trimmed (#196).
  const [id, setId] = useState("");
  const [password, setPassword] = useState("");

  const passwordErrorMessage = "Por favor, introduce tu contraseña";
  const idErrorMessage = "Por favor, introduce tu DNI/NIF";
  const { actions } = useSessionActions();
  const dispatchAuth = useAuthDispatch();
  const navigate = useNavigate();

  const validateInput = (username: string, password: string): boolean => {
    const newErrors = {
      id: !username,
      password: !password,
    };

    setFormErrors(newErrors);

    return !newErrors.id && !newErrors.password;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const remember = new FormData(event.currentTarget).get("remember") ? true : false;

    if (!validateInput(id, password)) return;

    // The username may be trimmed: the backend normalises the identity
    // document anyway. The password may not.
    const result = await actions.login.run({ username: id.trim(), password });
    if ("token" in result) {
      setLoginError(null);
      dispatchAuth({ token: result.token, remember });
      navigate("/");
      return;
    }

    setPassword("");
    setLoginError(
      result.failure.kind === "throttled"
        ? throttledMessage(result.failure.retryAfterSeconds)
        : "DNI/NIF o contraseña incorrectos",
    );
  };

  // What the page arrives with, announced through a region that is in place
  // before its text (ActionStatus): the notes below are only read in place.
  const arrivalMessages = loginError
    ? []
    : [
        sessionExpired && SESSION_EXPIRED_MESSAGE,
        passwordChanged && PASSWORD_CHANGED_MESSAGE,
        deregistered && DEREGISTERED_MESSAGE,
        passwordReset && PASSWORD_RESET_MESSAGE,
        invitationCommunity && invitationAcceptedLoginMessage(invitationCommunity),
        platformInvitationAccepted && PLATFORM_INVITATION_ACCEPTED_LOGIN_MESSAGE,
      ].filter((message): message is string => typeof message === "string");

  return (
    <Box
      sx={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        p: { xs: 2, sm: 3 },
      }}
    >
      <ActionStatus message={arrivalMessages.join(" ")} />
      <Paper
        elevation={0}
        sx={{
          maxWidth: 480,
          width: "100%",
          borderRadius: radii.large,
          boxShadow: shadows.auth,
          overflow: "hidden",
        }}
      >
        <Box
          sx={(theme) => ({
            background: theme.palette.primary.main,
            color: "white",
            p: { xs: 3, sm: 4 },
            textAlign: "center",
          })}
        >
          <Avatar
            sx={{
              bgcolor: alphas.white.soft,
              width: 64,
              height: 64,
              margin: "0 auto 16px",
            }}
          >
            <WavingHandOutlinedIcon sx={{ fontSize: 36 }} />
          </Avatar>
          <Typography
            variant="h4"
            component="h1"
            sx={{ mb: 1 }}
          >
            Bienvenide a ConLuz
          </Typography>
          <Typography
            variant="body1"
            sx={{
              opacity: 0.95,
            }}
          >
            Por favor, accede a tu cuenta introduciendo tu DNI/NIF y contraseña
          </Typography>
        </Box>

        <Box
          component="form"
          onSubmit={handleSubmit}
          sx={{
            p: { xs: 3, sm: 4 },
          }}
        >
          {sessionExpired && !loginError && (
            <Notice
              severity="warning"
              sx={{
                mb: 3,
                borderRadius: radii.default,
              }}
            >
              {SESSION_EXPIRED_MESSAGE}
            </Notice>
          )}

          {passwordChanged && !loginError && (
            <Notice
              severity="success"
              sx={{
                mb: 3,
                borderRadius: radii.default,
              }}
            >
              {PASSWORD_CHANGED_MESSAGE}
            </Notice>
          )}

          {deregistered && !loginError && (
            <Notice
              severity="success"
              sx={{
                mb: 3,
                borderRadius: radii.default,
              }}
            >
              {DEREGISTERED_MESSAGE}
            </Notice>
          )}

          {passwordReset && !loginError && (
            <Notice
              severity="success"
              sx={{
                mb: 3,
                borderRadius: radii.default,
              }}
            >
              {PASSWORD_RESET_MESSAGE}
            </Notice>
          )}

          {invitationCommunity && !loginError && (
            <Notice
              severity="success"
              sx={{
                mb: 3,
                borderRadius: radii.default,
              }}
            >
              {invitationAcceptedLoginMessage(invitationCommunity)}
            </Notice>
          )}

          {platformInvitationAccepted && !loginError && (
            <Notice
              severity="success"
              sx={{
                mb: 3,
                borderRadius: radii.default,
              }}
            >
              {PLATFORM_INVITATION_ACCEPTED_LOGIN_MESSAGE}
            </Notice>
          )}

          {loginError && (
            <Alert
              severity="error"
              sx={{
                mb: 3,
                borderRadius: radii.default,
              }}
            >
              {loginError}
            </Alert>
          )}

          <Box sx={sxStyles.flexColumnGap3}>
            <Box>
              <Typography
                sx={{
                  fontSize: fontSizes.md,
                  fontWeight: 600,
                  color: "text.primary",
                  mb: 1,
                }}
              >
                DNI/NIF
              </Typography>
              <TextField
                error={formErrors.id}
                helperText={formErrors.id ? idErrorMessage : ""}
                id="id"
                type="text"
                name="id"
                placeholder="Escribe aquí tu DNI/NIF"
                autoComplete="username"
                value={id}
                onChange={(e) => setId(e.target.value)}
                autoFocus
                required
                fullWidth
                variant="outlined"

              />
            </Box>

            <Box>
              <Typography
                sx={{
                  fontSize: fontSizes.md,
                  fontWeight: 600,
                  color: "text.primary",
                  mb: 1,
                }}
              >
                Contraseña
              </Typography>
              <PasswordInput
                error={formErrors.password}
                helperText={formErrors.password ? passwordErrorMessage : ""}
                id="password"
                name="password"
                placeholder="Escribe aquí tu contraseña"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                fullWidth
                variant="outlined"
              />
            </Box>

            <Box
              sx={{
                display: "flex",
                flexDirection: { xs: "column", sm: "row" },
                justifyContent: "space-between",
                alignItems: { xs: "flex-start", sm: "center" },
                gap: 1,
              }}
            >
              <FormControlLabel
                control={
                  <Checkbox
                    name="remember"
                    sx={(theme) => ({
                      color: theme.palette.primary.main,
                      "&.Mui-checked": {
                        color: theme.palette.primary.main,
                      },
                    })}
                  />
                }
                label={
                  <Typography
                    sx={{
                      fontSize: fontSizes.md,
                      color: "secondary.main",
                    }}
                  >
                    Recordarme
                  </Typography>
                }
              />
              <Link
                component={RouterLink}
                to="/forgot-password"
                underline="hover"
                sx={(theme) => ({
                  fontSize: fontSizes.md,
                  color: theme.palette.primary.main,
                  "&:hover": {
                    color: theme.palette.primary.dark,
                  },
                })}
              >
                ¿Olvidaste tu contraseña?
              </Link>
            </Box>

            <Button
              type="submit"
              variant="contained"
              fullWidth
              sx={(theme) => ({
                fontSize: fontSizes.xl,
                fontWeight: 600,
                padding: "12px", // 12px intentionally off-grid for button vertical rhythm
                background: theme.palette.primary.main,
                boxShadow: `0 4px 12px 0 ${alpha(theme.palette.primary.main, 0.4)}`,
                transition: interactiveTransition("250ms", "cubic-bezier(0.4, 0, 0.2, 1)"),
                "&:hover": {
                  boxShadow: `0 6px 16px 0 ${alpha(theme.palette.primary.main, 0.5)}`,
                  transform: `translateY(${motion.lift})`,
                },
              })}
            >
              Entrar
            </Button>

            <Box sx={{ textAlign: "center", mt: 2 }}>
              <Typography
                sx={{
                  fontSize: fontSizes.md,
                  color: "text.secondary",
                  mb: 1,
                }}
              >
                ¿No puedes acceder a la plataforma?
              </Typography>
              <Link
                component={RouterLink}
                to="/contact"
                underline="hover"
                sx={(theme) => ({
                  fontSize: fontSizes.md,
                  color: theme.palette.primary.main,
                  fontWeight: 600,
                  "&:hover": {
                    color: theme.palette.primary.dark,
                  },
                })}
              >
                Pide ayuda
              </Link>
            </Box>
          </Box>
        </Box>
      </Paper>
    </Box>
  );
};
