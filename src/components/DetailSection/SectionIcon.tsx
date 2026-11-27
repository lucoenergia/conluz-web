import type { FC } from "react";
import { Box, type SvgIconProps } from "@mui/material";
import { colors } from "../../theme/tokens";

export interface SectionIconProps {
  icon: FC<SvgIconProps>;
  /** The icon's colour, and the tint of the circle behind it. */
  accent?: { main: string; surface: string };
}

/**
 * The icon heading a section of a detail page, in a tinted circle. It only
 * labels the concept the title already names, so it is hidden from assistive
 * technology.
 */
export const SectionIcon: FC<SectionIconProps> = ({
  icon: Icon,
  accent = { main: colors.brand.main, surface: colors.brand.surface },
}) => (
  <Box
    aria-hidden
    sx={{
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      width: 40,
      height: 40,
      flexShrink: 0,
      borderRadius: "50%",
      bgcolor: accent.surface,
      color: accent.main,
    }}
  >
    <Icon fontSize="small" />
  </Box>
);
