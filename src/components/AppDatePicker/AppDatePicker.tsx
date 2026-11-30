import { useEffect, useRef, useState, type FC, type ReactNode } from "react";
import { DesktopDatePicker } from "@mui/x-date-pickers/DesktopDatePicker";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { esES } from "@mui/x-date-pickers/locales";
import dayjs, { type Dayjs } from "dayjs";
import "dayjs/locale/es";
import { todayInAppTimeZone } from "../../utils/zonedTime";

const LOCAL_DATE_FORMAT = "YYYY-MM-DD";

export interface AppDatePickerProps {
  label: string;
  /** Names the field for assistive technology only, with no visible label. */
  hideLabel?: boolean;
  /** The day, as the API writes a local date ("2026-03-01"), or null when empty. */
  value: string | null;
  /**
   * The day picked or typed, as "YYYY-MM-DD", or null while the field is empty
   * or holds a date it cannot read (half-typed): `onError` then says why.
   */
  onChange: (value: string | null) => void;
  /** The picker's own validation error ("invalidDate", "maxDate", …), or null once the field is valid. */
  onError?: (error: string | null) => void;
  /** Refuses any day after today in the app's time zone, the backend's "today", never the device's. */
  disableFuture?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  required?: boolean;
  /** Offers a button that empties the field. */
  clearable?: boolean;
  error?: boolean;
  helperText?: ReactNode;
  size?: "small" | "medium";
}

/** The day a "YYYY-MM-DD" value names, as the device's midnight of that day: no zone moves it. */
const toPickerValue = (value: string | null): Dayjs | null => (value === null ? null : dayjs(value));

/** The day the field holds, as "YYYY-MM-DD", or null when it holds none it can read. */
const toLocalDate = (value: Dayjs | null): string | null => (value?.isValid() ? value.format(LOCAL_DATE_FORMAT) : null);

/**
 * The date field for a day the app sends to the backend (UI-FMT-006): it takes
 * and returns a local date, "YYYY-MM-DD", and never converts through the
 * device's time zone. With `disableFuture`, the last day it allows is today in
 * Madrid. It opens its calendar in place, never in a modal of its own
 * (UI-OVL-011).
 */
export const AppDatePicker: FC<AppDatePickerProps> = ({
  label,
  hideLabel = false,
  value,
  onChange,
  onError,
  disableFuture = false,
  disabled,
  readOnly,
  required,
  clearable,
  error,
  helperText,
  size,
}) => {
  // The field's own value, so a half-typed date survives while the caller
  // holds null for it. It follows `value` whenever the caller sets a day other
  // than the last one reported.
  const [fieldValue, setFieldValue] = useState(() => toPickerValue(value));
  const [reported, setReported] = useState(value);
  if (value !== reported) {
    setReported(value);
    setFieldValue(toPickerValue(value));
  }

  // A field holding a day that does not exist (31/02) gives the caller null,
  // and MUI does not always call that an error: it is said here, so the
  // caller never reads it as an empty field. Reported after the render, as
  // MUI reports its own errors, so a caller patching its state from the
  // change it just received is not overwritten.
  const unreadable = fieldValue !== null && !fieldValue.isValid();
  const reportError = useRef(onError);
  reportError.current = onError;
  useEffect(() => {
    if (unreadable) reportError.current?.("invalidDate");
  }, [unreadable]);

  const handleChange = (next: Dayjs | null) => {
    const day = toLocalDate(next);
    setFieldValue(next);
    setReported(day);
    onChange(day);
  };

  return (
    <LocalizationProvider
      dateAdapter={AdapterDayjs}
      adapterLocale="es"
      localeText={esES.components.MuiLocalizationProvider.defaultProps.localeText}
    >
      <DesktopDatePicker
        label={hideLabel ? undefined : label}
        value={fieldValue}
        onChange={handleChange}
        onError={(reason) => onError?.(unreadable ? "invalidDate" : reason)}
        maxDate={disableFuture ? dayjs(todayInAppTimeZone()) : undefined}
        disabled={disabled}
        readOnly={readOnly}
        slotProps={{
          field: clearable === undefined ? undefined : { clearable },
          textField: {
            size,
            fullWidth: true,
            required,
            error,
            helperText,
            // Names the field's group, the element the date sections sit in.
            InputProps: hideLabel ? { "aria-label": label } : undefined,
          },
        }}
      />
    </LocalizationProvider>
  );
};
