import type { CSSObject, Theme } from "@mui/material/styles";

/** The id of a section's heading: the element that takes focus after a jump. */
export const sectionHeadingId = (sectionId: string) => `${sectionId}-heading`;

/** No focus ring when a pointer started the jump; a keyboard user still gets one. */
export const headingFocusSx = { "&:focus:not(:focus-visible)": { outline: "none" } } as const;

/**
 * Makes a heading the target a jump to its section moves focus to: it carries
 * the section's heading id and takes focus from code, never from Tab.
 */
export const sectionHeadingFocusProps = (sectionId: string) =>
  ({ id: sectionHeadingId(sectionId), tabIndex: -1, sx: headingFocusSx }) as const;

/**
 * Brings a section into view and moves focus to its heading, so a keyboard or
 * screen-reader user lands where the page scrolled to instead of staying on the
 * control they activated.
 */
export function scrollToSection(sectionId: string): void {
  document.getElementById(sectionId)?.scrollIntoView({ behavior: "smooth", block: "start" });
  document.getElementById(sectionHeadingId(sectionId))?.focus({ preventScroll: true });
}

/**
 * Keeps a section that was scrolled to clear of the fixed app bar. The bar is a
 * toolbar plus its own vertical padding (Header.tsx), so the margin is the
 * toolbar's height, at each breakpoint the theme defines it for, plus room for
 * that padding and some air.
 */
export const sectionScrollMarginSx = (theme: Theme): CSSObject => {
  const clearance = theme.spacing(4);
  const margin = (height: unknown) => `calc(${String(height)}px + ${clearance})`;
  const sx: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(theme.mixins.toolbar)) {
    if (key === "minHeight") sx.scrollMarginTop = margin(value);
    else if (value && typeof value === "object" && "minHeight" in value) {
      sx[key] = { scrollMarginTop: margin((value as { minHeight: unknown }).minHeight) };
    }
  }
  return sx as CSSObject;
};

