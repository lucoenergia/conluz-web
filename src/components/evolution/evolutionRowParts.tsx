import type { ReactNode } from "react";
import { Box, Typography } from "@mui/material";
import { colors, radii, shadows } from "../../theme/tokens";
import { formatKilowattHours } from "../../utils/formatEnergyFigures";
import type { SlotDetail } from "./evolutionChartOptions";
import { groupsOf, groupSum, type SegmentDefinition, type SeriesLook } from "./evolutionSeries";
import { PairedTerm } from "./PairedTerm";
import { StateMark, type StateMarkKind } from "./StateMark";
import { share, type PartialState, type RowSlot } from "./evolutionRows";

// The parts EnergyEvolutionRows and SavingsEvolutionRows share.
//
// Below sm, a bar chart turned 90° (#361, #425): a row per slot, top to
// bottom, with horizontal bars (UI-HIS-025, UI-CHT-001). The energy rows open
// the slot's detail beneath them (UI-HIS-026). Every figure and every word
// comes from the caller: the evolution card passes its view and copy, the
// member home its own view models.

const LABEL_WIDTH = 52;

/** The scale's quarter lines, behind the bars. */
const scaleLines = {
  backgroundImage: `repeating-linear-gradient(to right, ${colors.border.light} 0 1px, transparent 1px 25%)`,
} as const;

const rowLabelSx = (slot: RowSlot) =>
  ({
    flex: "none",
    width: LABEL_WIDTH,
    color: colors.text.body,
    fontWeight: slot.startsMonthOrYear ? 600 : 400,
    fontVariantNumeric: "tabular-nums",
    whiteSpace: "nowrap",
    textAlign: "left",
  }) as const;

const valueSx = (width: number) =>
  ({
    flex: "none",
    width,
    textAlign: "right",
    color: colors.text.primary,
    fontVariantNumeric: "tabular-nums",
    whiteSpace: "nowrap",
  }) as const;

/** A gap: the ring and its words, where the bars would be. */
const GapBars = ({ text }: { text: string }) => (
  <Box sx={{ display: "flex", alignItems: "center", gap: 0.75, height: 19 }}>
    <StateMark kind="ring" />
    <Typography component="span" variant="caption" sx={{ color: colors.text.secondary }}>
      {text}
    </Typography>
  </Box>
);

/** The row's frame: its label, its bars and its figure, with the week separator after a seventh day. */
export const RowFrame = ({
  slot,
  value,
  valueWidth,
  gapText,
  icon,
  children,
}: {
  slot: RowSlot;
  value: string;
  valueWidth: number;
  gapText: string;
  /** The row mark's icon, when the row carries one. */
  icon?: ReactNode;
  children: ReactNode;
}) => (
  <>
    {icon ? (
      <Typography
        component="span"
        variant="caption"
        sx={{ ...rowLabelSx(slot), display: "inline-flex", alignItems: "center", gap: 0.5 }}
      >
        {slot.rowLabel}
        <Box component="span" aria-hidden sx={{ display: "inline-flex" }}>
          {icon}
        </Box>
      </Typography>
    ) : (
      <Typography component="span" variant="caption" sx={rowLabelSx(slot)}>
        {slot.rowLabel}
      </Typography>
    )}
    <Box aria-hidden sx={{ flex: 1, minWidth: 0, ...scaleLines }}>
      {slot.state.kind === "gap" ? <GapBars text={gapText} /> : children}
    </Box>
    <Typography component="span" variant="caption" sx={valueSx(valueWidth)}>
      {value}
    </Typography>
  </>
);

/** A group's segments side by side in one bar, each as wide as its share of the group. */
const GroupSegments = ({ slot, group }: { slot: RowSlot; group: readonly SegmentDefinition<string>[] }) => (
  <>
    {group.map(({ key, color }) => (
      <Box
        key={key}
        sx={{
          flex: `${slot.values[key] ?? 0} 0 0`,
          bgcolor: color,
        }}
      />
    ))}
  </>
);

/** A bar after the first: one segment, or its segments side by side, with its own mark before it if it has one. */
const ThinBar = ({
  slot,
  group,
  scaleEnd,
  mark,
}: {
  slot: RowSlot;
  group: readonly SegmentDefinition<string>[];
  scaleEnd: number;
  mark: StateMarkKind | null;
}) => {
  const bar =
    group.length === 1 ? (
      <Box
        sx={{
          height: 6,
          width: share(groupSum(slot, group), scaleEnd),
          bgcolor: group[0].color,
        }}
      />
    ) : (
      <Box sx={{ display: "flex", height: 6, width: share(groupSum(slot, group), scaleEnd) }}>
        <GroupSegments slot={slot} group={group} />
      </Box>
    );
  if (!mark) return bar;
  return (
    <Box sx={{ display: "flex", alignItems: "center", gap: 0.5, height: 10 }}>
      <StateMark kind={mark} />
      {bar}
    </Box>
  );
};

/** The energy row's bars: the first group stacked in the thick bar, every other group in a thin bar beneath it. */
export const EnergyBars = <S extends RowSlot>({
  slot,
  look,
  scaleEnd,
  barMark,
  partialMark,
}: {
  slot: S;
  look: SeriesLook<string>;
  scaleEnd: number;
  barMark: (slot: S, groupIndex: number) => StateMarkKind | null;
  partialMark: (state: PartialState) => ReactNode;
}) => {
  const [first, ...others] = groupsOf(look.segments);
  const firstMark = barMark(slot, 0);
  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 0.25 }}>
      <Box sx={{ display: "flex", alignItems: "center", gap: 0.5, height: 11 }}>
        {firstMark && <StateMark kind={firstMark} />}
        <Box
          sx={{
            display: "flex",
            height: 11,
            width: share(slot.total, scaleEnd),
          }}
        >
          <GroupSegments slot={slot} group={first} />
        </Box>
        {slot.state.kind === "partial" && partialMark(slot.state)}
      </Box>
      {others.map((group, index) => (
        <ThinBar key={group[0].group} slot={slot} group={group} scaleEnd={scaleEnd} mark={barMark(slot, index + 1)} />
      ))}
    </Box>
  );
};

/** What the tooltip says, beneath the open row (UI-HIS-026). */
export const RowDetail = ({ id, detail: { title, lines, figures } }: { id: string; detail: SlotDetail }) => (
  <Box
    id={id}
    sx={{
      ml: `${LABEL_WIDTH + 8}px`,
      mt: 0.5,
      mb: 1,
      p: 1.5,
      display: "flex",
      flexDirection: "column",
      gap: 0.75,
      bgcolor: colors.background.paper,
      border: `1px solid ${colors.border.light}`,
      borderRadius: radii.default,
      boxShadow: shadows.dropdown,
    }}
  >
    <Typography variant="body2" sx={{ fontWeight: 600, color: colors.text.primary }}>
      {title}
    </Typography>
    {lines.map((line) => (
      <Typography key={line} variant="caption" sx={{ color: colors.text.body }}>
        {line}
      </Typography>
    ))}
    {figures.map(({ term, technical, swatch, value }) => (
      <Box key={term} sx={{ display: "flex", alignItems: "center", gap: 0.75 }}>
        <Box
          aria-hidden
          sx={{
            flex: "none",
            width: 10,
            height: 10,
            borderRadius: radii.small,
            bgcolor: swatch,
          }}
        />
        <Typography variant="body2" sx={{ flex: 1, minWidth: 0, color: colors.text.body }}>
          <PairedTerm term={term} technical={technical} />
        </Typography>
        <Typography
          variant="body2"
          sx={{
            fontWeight: 600,
            color: colors.text.primary,
            fontVariantNumeric: "tabular-nums",
            whiteSpace: "nowrap",
          }}
        >
          {value}
        </Typography>
      </Box>
    ))}
  </Box>
);

/** The energy scale above the rows: where it starts, its middle and its end, and the figures' column. */
export const EnergyScale = ({ scaleEnd, header, valueWidth }: { scaleEnd: number; header: string; valueWidth: number }) => (
  <Box
    aria-hidden
    sx={{
      display: "flex",
      gap: 1,
      pb: 0.5,
      borderBottom: `1px solid ${colors.text.muted}`,
    }}
  >
    <Box sx={{ flex: "none", width: LABEL_WIDTH }} />
    <Box
      sx={{
        flex: 1,
        minWidth: 0,
        display: "flex",
        justifyContent: "space-between",
      }}
    >
      {[0, scaleEnd / 2, scaleEnd].map((tick) => (
        <Typography
          key={tick}
          component="span"
          variant="caption"
          sx={{
            color: colors.text.secondary,
            fontVariantNumeric: "tabular-nums",
          }}
        >
          {formatKilowattHours(tick)}
        </Typography>
      ))}
    </Box>
    <Typography component="span" variant="caption" sx={{ ...valueSx(valueWidth), color: colors.text.secondary }}>
      {header}
    </Typography>
  </Box>
);
