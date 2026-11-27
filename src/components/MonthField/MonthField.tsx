import type { FC, ReactNode } from "react";
import { MenuItem, TextField } from "@mui/material";
import { monthLabel } from "../../utils/calendarMonth";

export interface MonthFieldProps {
  /** The month selected, as YYYY-MM. */
  selectedMonth: string;
  /** The months offered, as YYYY-MM, in the order they are listed. */
  monthOptions: readonly string[];
  onMonthChange: (month: string) => void;
  /** A line under the field, such as which months can be chosen. */
  helperText?: ReactNode;
  /**
   * The month to select is not known yet: the field is disabled and shows
   * none, rather than a month it would then replace.
   */
  loading?: boolean;
  /** Keeps the month shown but refuses a change, such as while a request for it is in flight. */
  disabled?: boolean;
  /** Names each option; by default the month alone, "Octubre de 2026". */
  optionLabel?: (month: string) => string;
}

/** "Mes": picks one calendar month among those offered, each named "Octubre de 2026". */
export const MonthField: FC<MonthFieldProps> = ({
  selectedMonth,
  monthOptions,
  onMonthChange,
  helperText,
  loading = false,
  disabled = false,
  optionLabel = monthLabel,
}) => (
  <TextField
    select
    size="small"
    label="Mes"
    value={loading ? "" : selectedMonth}
    disabled={loading || disabled}
    onChange={(event) => onMonthChange(event.target.value)}
    helperText={helperText}
    sx={(theme) => ({ width: { xs: "100%", sm: theme.spacing(35) } })}
  >
    {monthOptions.map((month) => (
      <MenuItem key={month} value={month}>
        {optionLabel(month)}
      </MenuItem>
    ))}
  </TextField>
);
