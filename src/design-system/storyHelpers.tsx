import { useEffect, useRef, useState, type ReactNode } from "react";
import { Box, Typography, type SxProps, type Theme } from "@mui/material";
import { colors, radii } from "../theme/tokens";
import { Icons } from "./primitives";

/**
 * Story-only helpers. Nothing in the app imports them (the design-system import
 * restriction in eslint.config.js keeps it so).
 */

/**
 * Renders its children and, once mounted, clicks the first element matching
 * `selector` inside them. For a disclosure that starts closed and has no prop to
 * render it open (an accordion, a header's details toggle): the story shows the
 * open state without a timer or a test step.
 */
export const OpenedOnMount = ({ selector, sx, children }: { selector: string; sx?: SxProps<Theme>; children: ReactNode }) => {
  const ref = useRef<HTMLDivElement>(null);
  // Guards the click, so an effect run twice (React's StrictMode) does not close what it opened.
  const opened = useRef(false);
  useEffect(() => {
    if (opened.current) return;
    opened.current = true;
    ref.current?.querySelector<HTMLElement>(selector)?.click();
  }, [selector]);
  return (
    <Box ref={ref} sx={sx}>
      {children}
    </Box>
  );
};

/**
 * Holds one value in state and hands it to `children` with its setter, so a
 * story can render a controlled component that responds to input: a `render`
 * returns `<Stateful initial={…}>{(value, setValue) => …}</Stateful>` rather
 * than calling a hook itself.
 */
export function Stateful<T>({ initial, children }: { initial: T; children: (value: T, setValue: (next: T) => void) => ReactNode }) {
  const [value, setValue] = useState(initial);
  return <>{children(value, setValue)}</>;
}

/**
 * A visible transcript of what a screen reader hears from a visually hidden
 * live region (ActionStatus, ResultStatus), which paints nothing itself. The
 * story mounts the real region beside it.
 */
export const ScreenReaderTranscript = ({ message, sx }: { message: string; sx?: SxProps<Theme> }) => (
  <Box
    sx={[
      {
        display: "flex",
        alignItems: "center",
        gap: 1,
        px: 1.5,
        py: 1,
        borderRadius: radii.small,
        border: "1px dashed",
        borderColor: colors.border.light,
        color: colors.text.subtle,
      },
      ...(Array.isArray(sx) ? sx : [sx]),
    ]}
  >
    <Icons.InfoOutlined fontSize="small" />
    <Typography variant="body2">{message ? `Lector de pantalla: «${message}»` : "Lector de pantalla: (sin anuncio)"}</Typography>
  </Box>
);
