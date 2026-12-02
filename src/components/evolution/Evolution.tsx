import type { FC, ReactNode } from "react";
import { Box, Typography, useMediaQuery, useTheme } from "@mui/material";
import { colors } from "../../theme/tokens";
import { NeutralNotice } from "../EnergyFigures/NeutralNotice";
import { swatch } from "../EnergyFigures/energyColors";
import { SeriesLegend, type LegendItem } from "./SeriesLegend";
import { EnergyEvolutionChart } from "./EnergyEvolutionChart";
import { SavingsEvolutionChart } from "./SavingsEvolutionChart";
import { EnergyEvolutionRows } from "./EnergyEvolutionRows";
import { SavingsEvolutionRows } from "./SavingsEvolutionRows";
import { slotDetail } from "./evolutionChartOptions";
import { StateMark, type StateMarkKind } from "./StateMark";
import type { EvolutionCopy, EvolutionView, SeriesLook } from "./evolutionSeries";

/** A slot's noun, in the rows' list names: "Tu energía por día". */
const UNIT = { hourly: "hora", daily: "día", monthly: "mes" } as const;

/** A legend group: its heading, then its swatches. */
const LegendGroup: FC<{ heading: string; items: LegendItem[] }> = ({ heading, items }) => (
  <Box role="group" aria-label={heading} sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", columnGap: 1, rowGap: 0.5 }}>
    <Typography variant="body2" sx={{ fontWeight: 600, color: colors.text.primary }}>
      {heading}:
    </Typography>
    <SeriesLegend items={items} />
  </Box>
);

const MARKER_KEY: { kind: StateMarkKind; label: string }[] = [
  { kind: "ring", label: "Sin datos: no hay lecturas" },
  { kind: "dot", label: "Cero medido" },
  { kind: "asterisk", label: "Datos parciales" },
];

/** What each mark on the charts means, in words. */
const MarkerKey: FC = () => (
  <Box
    component="ul"
    aria-label="Marcas de estado"
    sx={{ listStyle: "none", p: 0, m: 0, pt: 1.5, borderTop: `1px solid ${colors.border.light}`, display: "flex", flexWrap: "wrap", columnGap: 2, rowGap: 0.5 }}
  >
    {MARKER_KEY.map(({ kind, label }) => (
      <Box component="li" key={kind} sx={{ display: "flex", alignItems: "center", gap: 0.75 }}>
        <StateMark kind={kind} />
        <Typography variant="body2" sx={{ color: colors.text.body }}>
          {label}
        </Typography>
      </Box>
    ))}
  </Box>
);

export interface EvolutionProps {
  view: EvolutionView<string>;
  look: SeriesLook<string>;
  copy: EvolutionCopy;
  /** The page's own lines about the scope, in every tooltip and row detail. */
  extraLines: readonly string[];
  /**
   * The price the savings were estimated with, shown above the savings chart.
   * Mounted only when the series has savings, so a label that asks for its
   * price asks for nothing otherwise.
   */
  priceLabel: ReactNode;
}

/**
 * The body of an evolution card (#250, #401): the period's coverage and
 * notices, the energy chart with its legend and caption, the savings chart
 * with its price when the series has savings, and the key to the marks. From sm up the charts are
 * charts; below it, rows, and the page scrolls only vertically (UI-HIS-025).
 * The page puts it in its card, under `copy.title`.
 */
export const Evolution: FC<EvolutionProps> = ({ view, look, copy, extraLines, priceLabel }) => {
  const theme = useTheme();
  const isWide = useMediaQuery(theme.breakpoints.up("sm"), { noSsr: true });
  const segment = (key: string) => look.segments.find((candidate) => candidate.key === key)!;
  const { savings } = look;
  return (
    <>
      <Typography variant="body2" sx={{ color: colors.text.subtle }}>
        {view.coverageText}
      </Typography>
      {view.gapsNotice && <NeutralNotice>{view.gapsNotice}</NeutralNotice>}
      {view.partialNotice && <NeutralNotice>{view.partialNotice}</NeutralNotice>}
      <Box sx={{ display: "flex", flexWrap: "wrap", columnGap: 4, rowGap: 0.5 }}>
        {copy.legendGroups.map(({ heading, segments }) => (
          <LegendGroup
            key={heading}
            heading={heading}
            items={segments.map(segment).map(({ label, technicalTerm, color }) => ({ label, companion: technicalTerm, swatch: swatch.solid(color) }))}
          />
        ))}
      </Box>
      <Typography variant="body2" sx={{ color: colors.text.body }}>
        {isWide ? copy.caption.wide : copy.caption.narrow}
      </Typography>
      {isWide ? (
        <EnergyEvolutionChart view={view} look={look} extraLines={extraLines} />
      ) : (
        <EnergyEvolutionRows
          slots={view.slots}
          look={look}
          scaleEnd={view.rowScale.energyKWh}
          header={copy.rowHeader}
          listLabel={copy.rowsLabel(UNIT[view.granularity])}
          detail={(slot) => slotDetail(slot, look, extraLines)}
        />
      )}
      {savings && (
        <>
          <SeriesLegend items={[{ label: savings.label, swatch: swatch.solid(savings.color) }]} />
          {priceLabel}
          {isWide ? (
            <SavingsEvolutionChart view={view} look={look} savings={savings} extraLines={extraLines} />
          ) : (
            <SavingsEvolutionRows
              slots={view.slots}
              color={savings.color}
              scaleEnd={view.rowScale.savingsEur}
              listLabel={copy.savingsRowsLabel(UNIT[view.granularity])}
            />
          )}
        </>
      )}
      <MarkerKey />
    </>
  );
};
