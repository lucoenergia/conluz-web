import { Fragment, type FC, type ReactNode } from "react";
import { Box, ButtonBase, Typography, type SvgIconProps } from "@mui/material";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import { colors, fontSizes, radii } from "../../theme/tokens";
import { sxStyles } from "../../theme/sx";
import { scrollToSection } from "../DetailSection/sectionAnchors";

export type SummaryStatusTone = "positive" | "neutral";

/**
 * The colour of a status. Neither tone is an alert: a plant that is not set up
 * yet is in a normal state, and alert colour is kept for failures (UI-PLT-006).
 */
const TONE_COLOR: Record<SummaryStatusTone, string> = {
  positive: colors.success.main,
  neutral: colors.secondary.main,
};

export interface SummaryRowProps {
  label: string;
  /** A second line under the label, saying what the section is about. */
  description?: string;
  /** The icon of the section the row leads to, so the two read as one. */
  icon: FC<SvgIconProps>;
  /** Absent while the status is unknown: the row then claims nothing. */
  status?: { text: string; tone: SummaryStatusTone };
  /** The id of the section the row scrolls to (scrollToSection). */
  target: string;
}

/**
 * One row of a DetailSummary: the section's icon, its name, an optional status
 * and a chevron. Pressing it scrolls to the section and focuses its heading.
 */
export const SummaryRow: FC<SummaryRowProps> = ({ label, description, icon: Icon, status, target }) => (
  // A divider between rows, never above the first.
  <Box component="li" sx={{ "& + &": { borderTop: `1px solid ${colors.divider}` } }}>
    <ButtonBase
      onClick={() => scrollToSection(target)}
      aria-label={status ? `${label}: ${status.text}` : label}
      sx={{
        width: "100%",
        minHeight: 56,
        px: 0,
        py: 1.25,
        gap: 1,
        display: "flex",
        alignItems: "center",
        justifyContent: "flex-start",
        textAlign: "left",
        borderRadius: radii.default,
        "&:hover": { bgcolor: colors.background.surface },
        "&.Mui-focusVisible": { outline: `2px solid ${colors.brand.main}`, outlineOffset: 2 },
      }}
    >
      <Box
        aria-hidden
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          width: 36,
          height: 36,
          flexShrink: 0,
          borderRadius: "50%",
          bgcolor: colors.brand.surface,
          color: colors.brand.main,
        }}
      >
        <Icon fontSize="small" />
      </Box>
      {/* The label keeps its line; the status wraps between its parts instead,
          never narrower than its longest part. Both labels fit a 390px screen. */}
      {description ? (
        <Box component="span" sx={{ flex: "1 0 auto", display: "flex", flexDirection: "column" }}>
          <Typography component="span" sx={{ fontSize: fontSizes.lg, fontWeight: 600, color: colors.text.primary }}>
            {label}
          </Typography>
          <Typography component="span" variant="body2" sx={{ color: colors.text.subtle }}>
            {description}
          </Typography>
        </Box>
      ) : (
        <Typography component="span" sx={{ flex: "1 0 auto", fontSize: fontSizes.lg, fontWeight: 600, color: colors.text.primary }}>
          {label}
        </Typography>
      )}
      {status && (
        <Typography
          component="span"
          sx={{ flex: "0 1 auto", minWidth: "min-content", textAlign: "right", fontSize: fontSizes.sm }}
        >
          {/* Wraps only between its parts ("1 vigente ·" / "1 borrador"), never inside one. */}
          {status.text.split(" · ").map((part, index, parts) => (
            <Fragment key={part}>
              {index > 0 && " "}
              <Box component="span" sx={{ whiteSpace: "nowrap", color: TONE_COLOR[status.tone] }}>
                {index < parts.length - 1 ? `${part} ·` : part}
              </Box>
            </Fragment>
          ))}
        </Typography>
      )}
      <ChevronRightRoundedIcon aria-hidden fontSize="small" sx={{ color: colors.text.muted, flexShrink: 0 }} />
    </ButtonBase>
  </Box>
);

export interface DetailSummaryProps {
  /** The region's name. It is not shown: under the page's own header, the rows say what they are. */
  label: string;
  /** The rows, one SummaryRow per section the caller may see. */
  children: ReactNode;
}

/**
 * The summary under a detail page's header: one row per section, each a jump
 * to it, so a phone shows what the page holds without scrolling past its first
 * block. The page renders it only when it has a row to show.
 */
export const DetailSummary: FC<DetailSummaryProps> = ({ label, children }) => (
  <Box component="section" aria-label={label} sx={{ ...sxStyles.softPanel, py: { xs: 1, sm: 1.5 } }}>
    <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0 }}>
      {children}
    </Box>
  </Box>
);
