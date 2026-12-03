import type { FC } from "react";
import { useError, useErrorDismiss } from "../../context/error.context";
import { Alert, Box, Slide, Snackbar } from "@mui/material";

export const ErrorDisplay: FC = () => {
  const errors = useError();
  const dismiss = useErrorDismiss();
  return (
    <Box sx={{ position: "fixed", top: 0, right: 0, display: "grid", gap: 2 }}>
      {errors?.map(({ id, message, persistent }) => (
        <Snackbar
          key={id}
          open
          anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
          slots={{ transition: Slide }}
        >
          {/* A persistent message is something the user must do: a warning,
              closed only by its own button (#472). */}
          {persistent ? (
            <Alert severity="warning" onClose={() => dismiss(id)} closeText="Cerrar">
              {message}
            </Alert>
          ) : (
            <Alert severity="error">{message}</Alert>
          )}
        </Snackbar>
      ))}
    </Box>
  );
};
