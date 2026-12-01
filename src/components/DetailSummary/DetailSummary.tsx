import type { FC, ReactNode } from "react";
import { Box } from "@mui/material";
import { sxStyles } from "../../theme/sx";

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
