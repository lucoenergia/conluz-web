import type { ReactNode } from "react";
import { Typography } from "@mui/material";

/** Header text in the list-table style, for headers that wrap it (e.g. in a sort label). */
export const ListTableHeaderText = ({ children }: { children: ReactNode }) => (
  <Typography variant="subtitle2" sx={{ fontWeight: 600, color: "secondary.main" }}>
    {children}
  </Typography>
);
