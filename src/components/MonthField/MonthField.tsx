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
}

/** "Mes": picks one calendar month among those offered, each named "Octubre de 2026". */
export const MonthField: FC<MonthFieldProps> = ({ selectedMonth, monthOptions, onMonthChange, helperText }) => (
  <TextField
    select
    size="small"
    label="Mes"
    value={selectedMonth}
    onChange={(event) => onMonthChange(event.target.value)}
    helperText={helperText}
    sx={(theme) => ({ width: { xs: "100%", sm: theme.spacing(35) } })}
  >
    {monthOptions.map((month) => (
      <MenuItem key={month} value={month}>
        {monthLabel(month)}
      </MenuItem>
    ))}
  </TextField>
);
