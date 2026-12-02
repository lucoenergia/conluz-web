import { useId, useState } from "react";
import { Box, ButtonBase } from "@mui/material";
import { colors } from "../../theme/tokens";
import { formatKilowattHourAmount } from "../../utils/formatEnergyFigures";
import type { SlotDetail } from "./evolutionChartOptions";
import type { SeriesLook } from "./evolutionSeries";
import type { StateMarkKind } from "./StateMark";
import { EnergyBars, EnergyScale, RowDetail, RowFrame } from "./evolutionRowParts";
import {
  GAP_TEXT,
  VALUE_WIDTH,
  asterisk,
  defaultBarMark,
  energyRowName,
  rowSx,
  type RowMark,
  type RowMarks,
  type RowSlot,
} from "./evolutionRows";

export type { RowMark, RowSlot } from "./evolutionRows";

export interface EnergyEvolutionRowsProps<S extends RowSlot> extends RowMarks {
  slots: readonly S[];
  /** The segments of the bars: the first group stacks in the thick bar, every other group is a thin bar beneath it. */
  look: SeriesLook<string>;
  /** Where the one scale of the list ends, every bar on it. */
  scaleEnd: number;
  /** The heading of the figure column. */
  header: string;
  /** The list's name: "Tu energía por día". */
  listLabel: string;
  /** What the open row says beneath it. */
  detail: (slot: S) => SlotDetail;
  /** The row's figure. By default its first group's total, bare, since the scale names the unit. */
  value?: (slot: S) => string;
  /** The row's name. By default its date and its first group's total. */
  name?: (slot: S) => string;
  /** The figure column's width, in px. */
  valueWidth?: number;
  /** The mark before each bar, by group in order. By default a measured zero's dot before the first. */
  barMark?: (slot: S, groupIndex: number) => StateMarkKind | null;
  rowMark?: RowMark<S>;
}

/** Below sm, the energy chart: a button per slot that opens its detail beneath it, one at a time. */
export function EnergyEvolutionRows<S extends RowSlot>({
  slots,
  look,
  scaleEnd,
  header,
  listLabel,
  detail,
  value = (slot) => (slot.total === null ? "—" : formatKilowattHourAmount(slot.total)),
  name = energyRowName,
  valueWidth = VALUE_WIDTH.energy,
  barMark = defaultBarMark,
  rowMark,
  gapText = GAP_TEXT,
  partialMark = asterisk,
}: EnergyEvolutionRowsProps<S>) {
  const [open, setOpen] = useState<string | null>(null);
  const detailId = useId();
  return (
    <Box>
      <EnergyScale scaleEnd={scaleEnd} header={header} valueWidth={valueWidth} />
      <Box component="ul" aria-label={listLabel} sx={{ listStyle: "none", m: 0, p: 0 }}>
        {slots.map((slot) => {
          const isOpen = open === slot.key;
          const id = `${detailId}-${slot.key}`;
          const marked = rowMark?.applies(slot) ?? false;
          return (
            <Box component="li" key={slot.key}>
              <ButtonBase
                aria-label={marked ? `${name(slot)}, ${rowMark!.text}` : name(slot)}
                aria-expanded={isOpen}
                aria-controls={isOpen ? id : undefined}
                onClick={() => setOpen(isOpen ? null : slot.key)}
                sx={{
                  ...rowSx(slot),
                  width: "100%",
                  bgcolor: isOpen ? colors.brand.surface : marked ? rowMark!.tint : "transparent",
                  font: "inherit",
                }}
              >
                <RowFrame
                  slot={slot}
                  value={value(slot)}
                  valueWidth={valueWidth}
                  gapText={gapText}
                  icon={marked ? rowMark!.icon : undefined}
                >
                  <EnergyBars slot={slot} look={look} scaleEnd={scaleEnd} barMark={barMark} partialMark={partialMark} />
                </RowFrame>
              </ButtonBase>
              {isOpen && <RowDetail id={id} detail={detail(slot)} />}
            </Box>
          );
        })}
      </Box>
    </Box>
  );
}
