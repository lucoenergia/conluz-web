import { Icons, SectionIcon, colors } from "conluz-web";

/** The default accent: the brand colour on its tint. */
export const Default = () => <SectionIcon icon={Icons.ShowChartRounded} />;

/** A section that names its own accent. */
export const WithAccent = () => <SectionIcon icon={Icons.CalendarMonthRounded} accent={{ main: colors.success.main, surface: colors.success.surface }} />;
