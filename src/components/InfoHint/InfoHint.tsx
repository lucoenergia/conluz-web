import { useEffect, useId, useState, type FC } from "react";
import { Box, ClickAwayListener, IconButton, Paper, Popper, Typography } from "@mui/material";
import { visuallyHidden } from "@mui/utils";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import { colors, fontSizes, shadows } from "../../theme/tokens";

export interface InfoHintProps {
  /** What the hint explains, as the page labels it: the button is named "Qué es <field>". */
  field: string;
  /** The short explanation, shown in place and announced once. */
  text: string;
}

/**
 * A short explanation next to the figure or heading it explains (#486): an info
 * button that opens it in place on click, tap or keyboard activation, and
 * closes it with Escape, on a click outside, or on the button again. The page's
 * help dialog stays the full reference; this answers the question where it
 * arises.
 *
 * The text is announced through a polite live region that stays mounted and
 * empty until the hint opens, so it is read once, and only that way: the button
 * points at nothing with `aria-describedby`. The region is a `span`, so the
 * hint sits inline in a table header, a heading row or a figure.
 *
 * Under a coarse pointer the theme grows the button's target to 44px.
 */
export const InfoHint: FC<InfoHintProps> = ({ field, text }) => {
  const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null);
  const [open, setOpen] = useState(false);
  const bubbleId = useId();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      anchor?.focus();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, anchor]);

  return (
    <Box component="span" sx={{ display: "inline-flex", alignItems: "center", verticalAlign: "middle" }}>
      <IconButton
        ref={setAnchor}
        size="small"
        aria-label={`Qué es ${field}`}
        aria-expanded={open}
        aria-controls={open ? bubbleId : undefined}
        onClick={() => setOpen((isOpen) => !isOpen)}
        sx={{ color: colors.text.secondary, p: 0.25, ml: 0.25 }}
      >
        <InfoOutlinedIcon sx={{ fontSize: fontSizes.lg }} />
      </IconButton>
      <Box component="span" role="status" aria-live="polite" sx={visuallyHidden}>
        {open ? text : ""}
      </Box>
      <Popper open={open} anchorEl={anchor} placement="bottom-start" sx={{ zIndex: (theme) => theme.zIndex.tooltip }}>
        <ClickAwayListener
          // The button toggles on its own click; leaving it to the listener would reopen the hint.
          onClickAway={(event) => {
            if (anchor?.contains(event.target as Node)) return;
            setOpen(false);
          }}
        >
          <Paper
            id={bubbleId}
            elevation={0}
            sx={{ mt: 0.5, p: 1.5, maxWidth: 320, boxShadow: shadows.dropdown, border: `1px solid ${colors.border.light}` }}
          >
            <Typography sx={{ fontSize: fontSizes.sm, lineHeight: 1.5, color: colors.text.body }}>{text}</Typography>
          </Paper>
        </ClickAwayListener>
      </Popper>
    </Box>
  );
};
