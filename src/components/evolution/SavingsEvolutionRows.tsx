import { Box } from "@mui/material";
import { formatEuros } from "../../utils/formatEnergyFigures";
import { StateMark } from "./StateMark";
import { RowFrame } from "./evolutionRowParts";
import { GAP_TEXT, VALUE_WIDTH, asterisk, rowSx, savingsRowName, share, type RowMarks, type RowSlot } from "./evolutionRows";

export interface SavingsEvolutionRowsProps<S extends RowSlot> extends RowMarks {
  slots: readonly S[];
  /** The savings bars' colour token. */
  color: string;
  scaleEnd: number;
  /** The list's name: "Tu ahorro estimado por día". */
  listLabel: string;
  /** The row's name. By default its date and its amount. */
  name?: (slot: S) => string;
}

/** Below sm, the savings chart of a series that has savings: a row per slot, with its bar and its amount. */
export function SavingsEvolutionRows<S extends RowSlot>({
  slots,
  color,
  scaleEnd,
  listLabel,
  name = savingsRowName,
  gapText = GAP_TEXT,
  partialMark = asterisk,
}: SavingsEvolutionRowsProps<S>) {
  return (
    <Box component="ul" aria-label={listLabel} sx={{ listStyle: "none", m: 0, p: 0 }}>
      {slots.map((slot) => (
        <Box component="li" key={slot.key} aria-label={name(slot)} sx={rowSx(slot)}>
          <RowFrame
            slot={slot}
            value={slot.savingsEur === null ? "—" : formatEuros(slot.savingsEur)}
            valueWidth={VALUE_WIDTH.savings}
            gapText={gapText}
          >
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                gap: 0.5,
                height: 14,
              }}
            >
              {slot.savingsZero && <StateMark kind="dot" />}
              <Box
                sx={{
                  height: 10,
                  width: share(slot.savingsEur, scaleEnd),
                  bgcolor: color,
                }}
              />
              {slot.state.kind === "partial" && partialMark(slot.state)}
            </Box>
          </RowFrame>
        </Box>
      ))}
    </Box>
  );
}
