import { MonthField } from "conluz-web";
import { useState } from "react";

const RECENT_MONTHS = ["2026-11", "2026-10", "2026-09", "2026-08"];

/** The surplus claim's month, with the line saying which months it offers. */
export const WithHelperText = () => {
  const [month, setMonth] = useState("2026-10");
  return (
    <MonthField
      selectedMonth={month}
      monthOptions={RECENT_MONTHS}
      onMonthChange={setMonth}
      helperText="Solo meses cerrados. La distribuidora publica cada mes hacia el día 10 del siguiente."
    />
  );
};

/** A plain month picker, newest month first. */
export const Plain = () => {
  const [month, setMonth] = useState("2026-11");
  return <MonthField selectedMonth={month} monthOptions={RECENT_MONTHS} onMonthChange={setMonth} />;
};

const LABELS_WITH_HOURS: Record<string, string> = {
  "2026-11": "Noviembre de 2026 · 312 de 720 horas",
  "2026-10": "Octubre de 2026 · completo",
  "2026-09": "Septiembre de 2026 · completo",
  "2026-08": "Agosto de 2026 · 702 de 744 horas",
};

/** Each month with how complete its data is, as the hourly curve download offers them. */
export const WithOptionLabels = () => {
  const [month, setMonth] = useState("2026-10");
  return (
    <MonthField
      selectedMonth={month}
      monthOptions={RECENT_MONTHS}
      onMonthChange={setMonth}
      optionLabel={(option) => LABELS_WITH_HOURS[option]}
    />
  );
};

/** The months offered are still being looked up. */
export const Loading = () => (
  <MonthField selectedMonth="" monthOptions={[]} onMonthChange={() => {}} loading />
);
