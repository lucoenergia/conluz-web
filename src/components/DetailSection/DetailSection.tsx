import type { FC, ReactNode } from "react";
import { Box, type SvgIconProps, type SxProps, type Theme } from "@mui/material";
import { SectionHeading } from "../SectionHeading";
import { sxStyles } from "../../theme/sx";
import { colors } from "../../theme/tokens";
import { sectionHeadingId, sectionScrollMarginSx } from "./sectionAnchors";
import { SectionIcon } from "./SectionIcon";

export interface DetailSectionProps {
  /** Set when something on the screen jumps to this section. */
  id?: string;
  title: string;
  description: string;
  icon: FC<SvgIconProps>;
  /** The icon's colour, and the tint of the circle behind it. */
  accent?: { main: string; surface: string };
  /** Overrides of the card's own surface, such as a full-bleed card on a phone. */
  sx?: SxProps<Theme>;
  children: ReactNode;
}

/**
 * One block of a detail page, in the member home's language: a white card
 * headed by its icon in a tinted circle (SectionIcon).
 */
export const DetailSection: FC<DetailSectionProps> = ({
  id,
  title,
  description,
  icon,
  accent = { main: colors.brand.main, surface: colors.brand.surface },
  sx,
  children,
}) => {
  const headingId = id ? sectionHeadingId(id) : undefined;
  return (
    <Box
      component="section"
      id={id}
      aria-labelledby={headingId}
      aria-label={headingId ? undefined : title}
      sx={[{ ...sxStyles.softPanel, display: "flex", flexDirection: "column" }, sectionScrollMarginSx, ...(Array.isArray(sx) ? sx : [sx])]}
    >
      <Box sx={{ display: "flex", alignItems: "flex-start", gap: 1.5 }}>
        <SectionIcon icon={icon} accent={accent} />
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <SectionHeading title={title} description={description} headingId={headingId} />
        </Box>
      </Box>
      {children}
    </Box>
  );
};
