import { useState, type FC, type FormEvent } from "react";
import { Alert, Typography } from "@mui/material";
import { useNavigate } from "react-router";
import { AppModal } from "../components/Modals/AppModal";
import { ConfirmationActions } from "../components/Modals/ConfirmationActions";
import { PasswordInput } from "../components/Forms/PasswordInput";
import { Notice } from "../components/Notice";
import { useProfileActions } from "../hooks/actions";
import { useActiveCommunityDetails } from "../hooks/useActiveCommunityDetails";
import { useEndSession } from "../hooks/useEndSession";
import { throttledMessage } from "../errors/authErrors";
import { getFirstApiErrorMessage } from "../errors/apiErrorCatalogue";
import {
  classifyDeregistrationError,
  DEREGISTRATION_FAILED_MESSAGE,
  DEREGISTRATION_PASSWORD_INCORRECT_MESSAGE,
  LAST_PLATFORM_ADMIN_DEREGISTRATION_MESSAGE,
  lastActiveAdminDeregistrationMessage,
} from "../errors/deregistrationErrors";

/**
 * What deregistering does and keeps, and how to come back (UI-PRF-005). The
 * same for every caller: it holds for a person with no community, and a new
 * invitation is the way back whichever role they held (ACC-025).
 */
const CONSEQUENCES =
  "Dejarás de poder entrar en Conluz y se borrarán tu contraseña y tu email de acceso. Si eras miembro de alguna comunidad, tus datos como miembro de la comunidad se conservarán. Para volver a entrar, necesitarás una nueva invitación.";

const PASSWORD_ID = "deregisterPassword";

interface DeregisterDialogProps {
  onClose: () => void;
}

/**
 * Deregistering the caller from the platform (#483, ACC-025), behind their
 * current password. Mounted on open, so each opening starts with an empty
 * field.
 *
 * Every refusal is shown here and keeps the dialog open; only a wrong
 * password clears the field, since that is the value to type again. On 204
 * the backend has already ended the session of the request and cleared the
 * access cookie, so the session ends locally with no further request, and the
 * login page says why.
 */
export const DeregisterDialog: FC<DeregisterDialogProps> = ({ onClose }) => {
  const { deregister } = useProfileActions().actions;
  const { communities } = useActiveCommunityDetails();
  const endSession = useEndSession();
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const inFlight = deregister.isPending;

  const confirm = async () => {
    if (!password || inFlight) return;
    setFormError(null);
    setPasswordError(null);
    const result = await deregister.run({ password });
    if (result.ok) {
      endSession("deregistered");
      navigate("/login", { replace: true });
      return;
    }
    const failure = classifyDeregistrationError(result.error);
    switch (failure.kind) {
      case "currentPasswordIncorrect":
        setPassword("");
        setPasswordError(DEREGISTRATION_PASSWORD_INCORRECT_MESSAGE);
        break;
      case "throttled":
        setFormError(throttledMessage(failure.retryAfterSeconds));
        break;
      case "lastPlatformAdmin":
        setFormError(LAST_PLATFORM_ADMIN_DEREGISTRATION_MESSAGE);
        break;
      case "lastActiveAdmin":
        setFormError(
          lastActiveAdminDeregistrationMessage(
            communities.find((community) => community.id === failure.communityId)?.name,
          ),
        );
        break;
      case "unauthorized":
        // The token was already invalid: an expiry, not a refusal of this request.
        endSession("expired");
        break;
      case "other":
        setFormError(getFirstApiErrorMessage(failure.error, DEREGISTRATION_FAILED_MESSAGE));
        break;
    }
  };

  const handleSubmit = (event: FormEvent<HTMLElement>) => {
    event.preventDefault();
    void confirm();
  };

  return (
    <AppModal
      isOpen
      onClose={onClose}
      size="compact"
      dismissible={!inFlight}
      dirty={password !== ""}
      title="Darme de baja de la plataforma"
      onSubmit={handleSubmit}
      actions={
        <ConfirmationActions
          onConfirm={() => void confirm()}
          confirmLabel="Darme de baja"
          confirmColor="error"
          confirmDisabled={password === "" || inFlight}
          inFlight={inFlight}
        />
      }
    >
      <Notice severity="info">
        <Typography variant="body2">{CONSEQUENCES}</Typography>
      </Notice>
      {formError && <Alert severity="error">{formError}</Alert>}
      <PasswordInput
        id={PASSWORD_ID}
        name="password"
        label="Contraseña actual"
        autoComplete="current-password"
        value={password}
        onChange={(event) => {
          setPassword(event.target.value);
          setPasswordError(null);
        }}
        error={!!passwordError}
        helperText={passwordError ?? ""}
        required
        fullWidth
        slotProps={{ htmlInput: { readOnly: inFlight } }}
      />
    </AppModal>
  );
};
