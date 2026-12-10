import type { FC, ReactNode } from "react";
import { Box, Typography } from "@mui/material";
import type { UnallocatedShareResponse, UnallocatedSupplyResponse } from "../../../api/models";
import { InfoHint } from "../../../components/InfoHint";
import { ListTable, ListTableHeaderText } from "../../../components/ListTable";
import { RecordList, type RecordField } from "../../../components/RecordList";
import { ResponsiveRecordList } from "../../../components/ResponsiveRecordList";
import { useListLayout } from "../../../components/ResponsiveRecordList/useListLayout";
import { headingFocusSx } from "../../../components/DetailSection/sectionAnchors";
import { sxStyles } from "../../../theme/sx";
import { colors, fontSizes } from "../../../theme/tokens";
import { supplyDisplayLabel } from "../../../utils/supplyDisplayLabel";
import { UNATTRIBUTED_PRODUCTION_LABEL } from "./observedSharingLabels";
import {
  formatBeta,
  formatPoints,
  formatProductionShare,
  formatSignedPoints,
  formatWindow,
  isImpossibleUnattributedShare,
  NO_VALUE,
  toMillionths,
} from "./observedSharingFormat";
import { UNATTRIBUTED_PRODUCTION_ANCHOR } from "./observedSharingRoutes";
import { BREAKDOWN_HELP, breakdownTotals } from "./unattributedBreakdown";

/**
 * From ±0.05 percentage points, a supply's share without data or its deviation
 * earns it a row of its own; below, it adds up into "Resto de puntos" (UI-AGR-051).
 */
export const BREAKDOWN_ROW_THRESHOLD = 0.0005;

const IMPOSSIBLE_SHARE_WARNING =
  "Imposible: los puntos reciben más energía de la que produce la planta. Algún dato de Datadis es erróneo; revisa las anomalías con β observada muy alta.";

const explanation = ({ days, from, to }: UnallocatedShareResponse) =>
  `Parte de la producción de la planta que, según Datadis, no llegó a ningún punto con datos durante la aplicación de este acuerdo (${days} ${days === 1 ? "día medible" : "días medibles"} ${formatWindow(from, to)}).`;

/**
 * A row of the breakdown: a supply the backend lists, the rest of them added
 * up, the share registered for no supply or not observable, or the total.
 * Every figure is in millionths of the production, from the backend's values.
 */
type BreakdownRow =
  | { kind: "supply"; supply: UnallocatedSupplyResponse }
  | { kind: "rest"; withoutData: number; lacked: number }
  | { kind: "unregistered"; contribution: number }
  | { kind: "total"; withoutData: number; lacked: number; contribution: number };

/** What a supply lacked (+) or had in excess (−): its deviation with the sign reversed (UI-AGR-051). */
const lackedOf = (supply: UnallocatedSupplyResponse) => -toMillionths(supply.deviation);

/**
 * The supplies whose share without data or deviation reaches the threshold,
 * in the backend's order, then the others added up, when there are any, the
 * share not registered or not observable when it is not 0, and the total of
 * each column. Sums of the backend's values in millionths; nothing is
 * recomputed, so the total of Aporte is the unattributed production whenever
 * the backend's parts add up to it.
 */
function breakdownRows(share: UnallocatedShareResponse): BreakdownRow[] {
  const threshold = toMillionths(BREAKDOWN_ROW_THRESHOLD);
  const listed = (supply: UnallocatedSupplyResponse) =>
    Math.abs(toMillionths(supply.shareWithoutData)) >= threshold || Math.abs(toMillionths(supply.deviation)) >= threshold;
  const sumOf = (supplies: UnallocatedSupplyResponse[]) => ({
    withoutData: supplies.reduce((sum, supply) => sum + toMillionths(supply.shareWithoutData), 0),
    lacked: supplies.reduce((sum, supply) => sum + lackedOf(supply), 0),
  });
  const rest = share.supplies.filter((supply) => !listed(supply));
  const rows: BreakdownRow[] = share.supplies.filter(listed).map((supply) => ({ kind: "supply", supply }));
  if (rest.length > 0) rows.push({ kind: "rest", ...sumOf(rest) });
  const totals = breakdownTotals(share);
  if (totals.unregistered !== 0) rows.push({ kind: "unregistered", contribution: totals.unregistered });
  rows.push({ kind: "total", withoutData: totals.withoutData, lacked: totals.lacked, contribution: totals.contribution });
  return rows;
}

const REST_LABEL = "Resto de puntos";
const UNREGISTERED_LABEL = "Sin registrar o no observable";
const TOTAL_LABEL = "Total (producción no atribuida)";

const COLUMN = {
  registeredBeta: "β registrada",
  withoutData: "Sin datos",
  lacked: "Le faltó (+) / le sobró (−)",
  contribution: "Aporte = Sin datos + Le faltó",
} as const;

const rowKey = (row: BreakdownRow) => (row.kind === "supply" ? row.supply.supply.id : row.kind);
const rowTitle = (row: BreakdownRow) => {
  switch (row.kind) {
    case "supply":
      return supplyDisplayLabel(row.supply.supply);
    case "rest":
      return REST_LABEL;
    case "unregistered":
      return UNREGISTERED_LABEL;
    case "total":
      return TOTAL_LABEL;
  }
};

/** The help beside the label of a row that is no supply's: the share registered for none, and the total. */
const rowHint = (row: BreakdownRow): ReactNode => {
  if (row.kind === "unregistered") return <InfoHint field={UNREGISTERED_LABEL} text={BREAKDOWN_HELP.unregistered} />;
  if (row.kind === "total") return <InfoHint field="Total" text={BREAKDOWN_HELP.total} />;
  return undefined;
};

const withoutDataOf = (row: BreakdownRow) => {
  if (row.kind === "supply") return toMillionths(row.supply.shareWithoutData);
  return row.kind === "unregistered" ? null : row.withoutData;
};
const lackedOfRow = (row: BreakdownRow) => {
  if (row.kind === "supply") return lackedOf(row.supply);
  return row.kind === "unregistered" ? null : row.lacked;
};
const contributionOf = (row: BreakdownRow) => {
  if (row.kind === "supply") return toMillionths(row.supply.shareWithoutData) + lackedOf(row.supply);
  if (row.kind === "rest") return row.withoutData + row.lacked;
  return row.contribution;
};

/**
 * "N días sin datos · X % de la producción", X the share of the production
 * the supply's days without data held: its share without data over its
 * registered β. A supply with β 0 holds none, so it gives the days alone.
 */
const daysWithoutData = (row: BreakdownRow) => {
  if (row.kind !== "supply" || row.supply.daysWithoutData === 0) return null;
  const { daysWithoutData: days, registeredBeta, shareWithoutData } = row.supply;
  const counted = `${days} ${days === 1 ? "día sin datos" : "días sin datos"}`;
  if (toMillionths(registeredBeta) <= 0) return counted;
  return `${counted} · ${formatProductionShare(shareWithoutData / registeredBeta)} de la producción`;
};

/** A total figure reads in bold; an impossible total of Aporte in the warning tone (UI-AGR-039). */
const Figure: FC<{ row: BreakdownRow; warning?: boolean; children: ReactNode }> = ({ row, warning = false, children }) =>
  row.kind === "total" ? (
    <Box component="span" sx={{ fontWeight: 600, color: warning ? colors.warning.main : colors.text.primary }}>
      {children}
    </Box>
  ) : (
    <>{children}</>
  );

const registeredBeta = (row: BreakdownRow) => (row.kind === "supply" ? formatBeta(row.supply.registeredBeta) : NO_VALUE);

const withoutData = (row: BreakdownRow): ReactNode => {
  const value = withoutDataOf(row);
  if (value === null) return NO_VALUE;
  const days = daysWithoutData(row);
  return (
    <>
      <Figure row={row}>{formatPoints(value)}</Figure>
      {days && (
        <Typography component="span" variant="body2" sx={{ display: "block", color: colors.text.subtle }}>
          {days}
        </Typography>
      )}
    </>
  );
};

const lacked = (row: BreakdownRow): ReactNode => {
  const value = lackedOfRow(row);
  return value === null ? NO_VALUE : <Figure row={row}>{formatSignedPoints(value)}</Figure>;
};

/** A column's header: its label with its help next to it. */
const Header: FC<{ label: string; field: string; help: string }> = ({ label, field, help }) => (
  <Box component="span" sx={{ display: "inline-flex", alignItems: "center", flexWrap: "wrap" }}>
    <ListTableHeaderText>{label}</ListTableHeaderText>
    <InfoHint field={field} text={help} />
  </Box>
);

const HEADERS = {
  registeredBeta: <Header label={COLUMN.registeredBeta} field={COLUMN.registeredBeta} help={BREAKDOWN_HELP.registeredBeta} />,
  withoutData: <Header label={COLUMN.withoutData} field={COLUMN.withoutData} help={BREAKDOWN_HELP.withoutData} />,
  lacked: <Header label={COLUMN.lacked} field={COLUMN.lacked} help={BREAKDOWN_HELP.lacked} />,
  contribution: <Header label={COLUMN.contribution} field="Aporte" help={BREAKDOWN_HELP.contribution} />,
};

interface UnattributedProductionSectionProps {
  share: UnallocatedShareResponse;
  /** The hash of a supply's row on the page, or undefined when the page lists none for it. */
  rowHash: (supplyId: string) => string | undefined;
  /** What follows the breakdown: the data gaps (UI-AGR-052). */
  children?: ReactNode;
}

/**
 * "Producción no atribuida" (UI-AGR-040, UI-AGR-051): what it is, over which
 * measurable days, and where it comes from, supply by supply, as the backend
 * breaks it down. Each supply's Aporte is its share without data plus what it
 * lacked, and the total row sums every column, the share not registered or not
 * observable included, so the total of Aporte reads as the unattributed
 * production (#486). Each figure has its help next to it (UI-AGR-038), and each
 * supply leads to its own row of the page. An impossible total keeps its
 * warning (UI-AGR-039).
 */
export const UnattributedProductionSection: FC<UnattributedProductionSectionProps> = ({ share, rowHash, children }) => {
  const layout = useListLayout();
  const rows = breakdownRows(share);
  const impossible = isImpossibleUnattributedShare(share.unallocated);
  const href = (row: BreakdownRow) => (row.kind === "supply" ? rowHash(row.supply.supply.id) : undefined);
  const contribution = (row: BreakdownRow): ReactNode => (
    <Figure row={row} warning={impossible}>
      {formatPoints(contributionOf(row))}
    </Figure>
  );
  const fields = (row: BreakdownRow): RecordField[] => [
    { label: COLUMN.registeredBeta, value: registeredBeta(row) },
    { label: COLUMN.withoutData, value: withoutData(row) },
    { label: COLUMN.lacked, value: lacked(row) },
    { label: COLUMN.contribution, value: contribution(row) },
  ];

  // Stacked rows have no column headers: each figure's help is given once, above them.
  const legend = layout === "narrow" && (
    <Box
      sx={{ display: "flex", flexWrap: "wrap", columnGap: 2, rowGap: 0.5, px: 2, py: 1.5, borderBottom: `1px solid ${colors.divider}` }}
    >
      {Object.entries(HEADERS).map(([key, header]) => (
        <Box key={key} component="span">
          {header}
        </Box>
      ))}
    </Box>
  );

  return (
    <Box component="section" aria-labelledby={UNATTRIBUTED_PRODUCTION_ANCHOR} sx={sxStyles.pageContainer}>
      <Box sx={{ mb: 2.5 }}>
        <Typography
          id={UNATTRIBUTED_PRODUCTION_ANCHOR}
          tabIndex={-1}
          variant="h6"
          component="h2"
          sx={{
            fontWeight: 700,
            color: colors.text.primary,
            scrollMarginTop: (theme) => theme.spacing(10),
            ...headingFocusSx,
          }}
        >
          {UNATTRIBUTED_PRODUCTION_LABEL}
        </Typography>
        <Typography
          sx={{ mt: 0.75, fontSize: fontSizes.xl, lineHeight: 1.5, color: colors.text.secondary, textWrap: "pretty" }}
        >
          {explanation(share)}
        </Typography>
        {impossible && (
          <Typography variant="body2" sx={{ mt: 0.75, color: colors.text.body }}>
            {IMPOSSIBLE_SHARE_WARNING}
          </Typography>
        )}
      </Box>
      <ResponsiveRecordList
        header={legend}
        narrow={
          <RecordList
            label="Producción no atribuida por punto"
            items={rows.map((row) => ({
              id: rowKey(row),
              title: rowTitle(row),
              avatar: rowHint(row),
              href: href(row),
              lines: row.kind === "supply" ? [row.supply.supply.code] : [],
              fields: fields(row),
            }))}
          />
        }
        wide={
          <ListTable<BreakdownRow>
            rows={rows}
            getRowKey={rowKey}
            isLoading={false}
            title={{
              header: "Punto",
              text: rowTitle,
              href,
              leading: rowHint,
              secondary: (row) => (row.kind === "supply" ? [row.supply.supply.code] : []),
              width: "28%",
            }}
            columns={[
              { key: "registeredBeta", header: HEADERS.registeredBeta, render: registeredBeta, width: "14%" },
              { key: "withoutData", header: HEADERS.withoutData, render: withoutData, width: "22%" },
              { key: "lacked", header: HEADERS.lacked, render: lacked, width: "18%" },
              { key: "contribution", header: HEADERS.contribution, render: contribution },
            ]}
          />
        }
      />
      {children}
    </Box>
  );
};
