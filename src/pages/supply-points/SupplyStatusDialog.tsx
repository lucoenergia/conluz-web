import { useEffect, useRef, useState, type FC, type FormEvent } from "react";
import { Box, CircularProgress } from "@mui/material";
import SearchOffIcon from "@mui/icons-material/SearchOff";
import { EmptyState } from "../../components/EmptyState";
import { LoadErrorAlert } from "../../components/LoadErrorAlert";
import { SupplyStatusOverlay } from "../../components/SupplyStatusOverlay";
import { useSuccessDispatch } from "../../context/success.context";
import { useSupplyActions } from "../../hooks/actions";
import { useActiveCommunityName } from "../../hooks/useActiveCommunityName";
import { formatLocalDate, NUMERIC_CALENDAR_DATE } from "../../utils/formatCalendarDate";
import { supplyDisplayLabel } from "../../utils/supplyDisplayLabel";
import type { SupplyStatusAction } from "../../utils/supplyStatus";
import { todayInAppTimeZone } from "../../utils/zonedTime";
import { dateProblemOf, focusDateField } from "./supplyDateAction";
import { STATUS_DATE_LATER, supplyStatusCopy, supplyStatusRefusalOf } from "./supplyStatus";
import { useSupplyInActiveCommunity } from "./useSupplyInActiveCommunity";

interface SupplyStatusDialogProps {
  supplyId: string;
  action: SupplyStatusAction;
  onClose: () => void;
}

/**
 * "Dar de baja", "Reactivar" and the correction of the last status change's
 * date (#472), over the page that opened it. Mounted on open, so every opening
 * starts from its own date.
 */
export const SupplyStatusDialog: FC<SupplyStatusDialogProps> = ({ supplyId, action, onClose }) => {
  const { supply, isNotFound, error, refetch } = useSupplyInActiveCommunity(supplyId);
  const actions = useSupplyActions().forSupply(supply).actions;
  const statusAction = { disable: actions.disable, enable: actions.enable, correct: actions.correctStatusDate }[action];
  const successDispatch = useSuccessDispatch();
  const communityName = useActiveCommunityName();

  // Today in the app's time zone, fixed when the overlay opens: the backend
  // refuses a later date by that calendar, not the device's.
  const [today] = useState(todayInAppTimeZone);
  // A change starts today; a correction starts from the date it corrects,
  // known once the supply has loaded. Undefined until the admin picks one.
  const initialDate = action === "correct" ? (supply?.statusEffectiveDate ?? null) : today;
  const [pickedDate, setPickedDate] = useState<string | null | undefined>(undefined);
  const date = pickedDate === undefined ? initialDate : pickedDate;
  const [dateError, setDateError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  // The ref answers a second submit before the first has re-rendered; the
  // state locks the overlay and the input (UI-OVL-002).
  const sendingRef = useRef(false);
  const [sending, setSending] = useState(false);
  const [dateRefused, setDateRefused] = useState(false);
  const dateRef = useRef<HTMLDivElement>(null);

  const copy = supplyStatusCopy(action, supply?.enabled ?? true);
  const dateProblem = dateProblemOf(date, today, STATUS_DATE_LATER);

  // Once the input is editable again, a refused date takes focus.
  useEffect(() => {
    if (sending || !dateRefused) return;
    focusDateField(dateRef.current);
    setDateRefused(false);
  }, [sending, dateRefused]);

  const handleSubmit = async (event: FormEvent<HTMLElement>) => {
    event.preventDefault();
    if (!supply || !statusAction || !date || dateProblem || sendingRef.current) return;
    sendingRef.current = true;
    setSending(true);
    setDateError(null);
    setFormError(null);
    const outcome = await statusAction.run(date);
    sendingRef.current = false;
    setSending(false);
    if ("ok" in outcome) {
      onClose();
      successDispatch(copy.success(supplyDisplayLabel(supply), formatLocalDate(date, NUMERIC_CALENDAR_DATE)));
      return;
    }
    // The overlay stays as it was filled in.
    const refusal = supplyStatusRefusalOf(outcome.error);
    if ("field" in refusal) {
      setDateError(refusal.message);
      setDateRefused(true);
    } else {
      setFormError(refusal.form);
    }
  };

  // The same answers the supply detail page gives for a supply it cannot show.
  const status = isNotFound ? (
    <EmptyState
      icon={SearchOffIcon}
      title="Punto de suministro no encontrado"
      subtitle="Este punto de suministro no existe o no tienes acceso a su comunidad."
    />
  ) : error ? (
    <LoadErrorAlert
      message="Ha habido un problema al cargar la información de este punto de suministro. Por favor, inténtalo más tarde"
      onRetry={() => void refetch()}
    />
  ) : (
    <Box sx={{ display: "flex", justifyContent: "center", py: 4 }}>
      <CircularProgress aria-label="Cargando..." />
    </Box>
  );

  // The supply as the app names it everywhere (UI-SUP-010), with its CUPS
  // unless that is already its name.
  const label = supply && supplyDisplayLabel(supply);
  const supplyLabel = supply && (label === supply.code ? label : `${label} · ${supply.code}`);

  return (
    <SupplyStatusOverlay
      title={copy.title}
      communityName={communityName}
      supplyLabel={supplyLabel}
      status={status}
      dateLabel={copy.dateLabel}
      date={date}
      onDateChange={(value) => {
        setPickedDate(value);
        setDateError(null);
      }}
      dateError={dateError ?? dateProblem}
      dateFieldRef={dateRef}
      consequences={copy.consequences}
      refusal={formError}
      submitLabel={copy.submit}
      submittingLabel={copy.submitting}
      sending={sending}
      canSubmit={!!supply && !!statusAction && !dateProblem}
      dirty={date !== initialDate}
      onSubmit={handleSubmit}
      onClose={onClose}
    />
  );
};
