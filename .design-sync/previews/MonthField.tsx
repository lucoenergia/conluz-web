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
