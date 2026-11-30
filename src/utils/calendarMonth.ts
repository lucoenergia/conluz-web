import { formatLocalDate } from "./formatCalendarDate";

/** A month in a sentence: "octubre de 2026". Calendar text, so no time zone moves it. */
export const monthPhrase = (month: string): string =>
  formatLocalDate(`${month}-01`, { day: undefined, month: "long", year: "numeric" });

/** A month as an option of a selector: "Octubre de 2026". */
export const monthLabel = (month: string): string => {
  const phrase = monthPhrase(month);
  return phrase.charAt(0).toUpperCase() + phrase.slice(1);
};

/** A calendar month as the API writes it: "2026-11". */
export const toMonthParam = ({ year, month }: { year: number; month: number }): string =>
  `${year}-${String(month).padStart(2, "0")}`;
