import type { FC, FormEvent, ReactNode, RefObject } from "react";
import { Alert, Box, Button, CircularProgress, Stack, Typography } from "@mui/material";
import { AppModal } from "../Modals/AppModal";
import { ModalCancelButton } from "../Modals/ModalCancelButton";
import { AppDatePicker } from "../AppDatePicker";
import { CommunityScopeHeader } from "../CommunityScopeHeader";

export interface SupplyStatusOverlayProps {
  /** The action's title: "Dar de baja el punto de suministro", and so on. */
  title: string;
  /** The community the change lands in, named on the header line (#186). Undefined while it loads. */
  communityName: string | undefined;
  /**
   * The supply as the app names it (UI-SUP-010), with its CUPS. Undefined while
   * the supply is not shown: `status` takes the body's place.
   */
  supplyLabel: string | undefined;
  /** What the body shows while there is no supply: a spinner, an empty state or a retry. */
  status?: ReactNode;
  dateLabel: string;
  /** YYYY-MM-DD, or null when the field holds no valid day. */
  date: string | null;
  onDateChange: (date: string | null) => void;
  /** Said on the date field: a day that cannot be sent, or a refused one. */
  dateError?: string | null;
  /** Wraps the date field, so a refused date can take focus. */
  dateFieldRef?: RefObject<HTMLDivElement | null>;
  /** The consequences, one line each, as neutral text. */
  consequences: readonly string[];
  /** A refusal that names no input, shown above the submit. */
  refusal?: string | null;
  submitLabel: string;
  /** The submit's label while the change is in flight. */
  submittingLabel: string;
  /** In flight: the field is read-only and nothing closes the overlay (UI-OVL-002). */
  sending: boolean;
  canSubmit: boolean;
  /** The date differs from the one the overlay opened with: a close attempt asks first. */
  dirty: boolean;
  onSubmit: (event: FormEvent<HTMLElement>) => void;
  onClose: () => void;
}

/**
 * A supply's status change in the shared overlay (#472): "Dar de baja",
 * "Reactivar", or the correction of the date of its last change. The
 * consequences and the submit are the confirmation: no second dialog asks
 * again.
 */
export const SupplyStatusOverlay: FC<SupplyStatusOverlayProps> = ({
  title,
  communityName,
  supplyLabel,
  status,
  dateLabel,
  date,
  onDateChange,
  dateError,
  dateFieldRef,
  consequences,
  refusal,
  submitLabel,
  submittingLabel,
  sending,
  canSubmit,
  dirty,
  onSubmit,
  onClose,
}) => (
  <AppModal
    isOpen
    onClose={onClose}
    title={title}
    scopeHeader={<CommunityScopeHeader name={communityName} />}
    dismissible={!sending}
    dirty={dirty}
    onSubmit={onSubmit}
    actions={
      <>
        <ModalCancelButton disabled={sending} />
        <Button
          type="submit"
          variant="contained"
          disabled={sending || !canSubmit}
          startIcon={sending ? <CircularProgress color="inherit" size={16} /> : undefined}
        >
          {sending ? submittingLabel : submitLabel}
        </Button>
      </>
    }
  >
    {supplyLabel === undefined ? (
      status
    ) : (
      <>
        <Typography color="text.secondary">{supplyLabel}</Typography>
        <Box ref={dateFieldRef}>
          <AppDatePicker
            label={dateLabel}
            value={date}
            onChange={onDateChange}
            disableFuture
            readOnly={sending}
            required
            error={!!dateError}
            helperText={dateError ?? undefined}
          />
        </Box>
        {/* Neutral text, not a notice or an alert: nothing has gone wrong. */}
        {consequences.length > 1 ? (
          <Stack component="ul" spacing={1} sx={{ m: 0, pl: 2.5, color: "text.primary" }}>
            {consequences.map((line) => (
              <Typography key={line} component="li" variant="body2">
                {line}
              </Typography>
            ))}
          </Stack>
        ) : (
          <Typography variant="body2" color="text.primary">
            {consequences[0]}
          </Typography>
        )}
        {/* A refusal that names no input stays above the submit, where it is read before trying again. */}
        {refusal && <Alert severity="error">{refusal}</Alert>}
      </>
    )}
  </AppModal>
);
