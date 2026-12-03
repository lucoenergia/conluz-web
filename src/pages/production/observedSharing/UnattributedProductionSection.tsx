import type { FC, ReactNode } from "react";
import { Box, Typography } from "@mui/material";
import type { UnallocatedShareResponse, UnallocatedSupplyResponse } from "../../../api/models";
import { ListTable } from "../../../components/ListTable";
import { RecordList, type RecordField } from "../../../components/RecordList";
import { ResponsiveRecordList } from "../../../components/ResponsiveRecordList";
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

/**
 * From ±0.05 percentage points, a supply's share without data or its deviation
 * earns it a row of its own; below, it adds up into "Resto de puntos" (UI-AGR-051).
 */
export const BREAKDOWN_ROW_THRESHOLD = 0.0005;

const IMPOSSIBLE_SHARE_WARNING =
  "Imposible: los puntos reciben más energía de la que produce la planta. Algún dato de Datadis es erróneo; revisa las anomalías con β observada muy alta.";

const DEVIATION_HEADER = "Recibido de más (+) / de menos (−)";

const explanation = ({ days, from, to }: UnallocatedShareResponse) =>
  `Parte de la producción de la planta que, según Datadis, no llegó a ningún punto con datos durante la aplicación de este acuerdo (${days} ${days === 1 ? "día medible" : "días medibles"} ${formatWindow(from, to)}).`;

/** A row of the breakdown: a supply the backend lists, or the rest of them added up. */
type BreakdownRow =
  | { kind: "supply"; supply: UnallocatedSupplyResponse }
  | { kind: "rest"; shareWithoutData: number; deviation: number };

/**
 * The supplies whose share without data or deviation reaches the threshold,
 * in the backend's order, then the others' two parts added up, when there are
 * any. Sums of the backend's values in millionths; nothing is recomputed.
 */
function breakdownRows(supplies: UnallocatedSupplyResponse[]): BreakdownRow[] {
  const threshold = toMillionths(BREAKDOWN_ROW_THRESHOLD);
  const listed = (supply: UnallocatedSupplyResponse) =>
    Math.abs(toMillionths(supply.shareWithoutData)) >= threshold || Math.abs(toMillionths(supply.deviation)) >= threshold;
  const rest = supplies.filter((supply) => !listed(supply));
  const rows: BreakdownRow[] = supplies.filter(listed).map((supply) => ({ kind: "supply", supply }));
  if (rest.length > 0) {
    rows.push({
      kind: "rest",
      shareWithoutData: rest.reduce((sum, supply) => sum + toMillionths(supply.shareWithoutData), 0),
      deviation: rest.reduce((sum, supply) => sum + toMillionths(supply.deviation), 0),
    });
  }
  return rows;
}

const REST_LABEL = "Resto de puntos";

const rowKey = (row: BreakdownRow) => (row.kind === "supply" ? row.supply.supply.id : "rest");
const rowTitle = (row: BreakdownRow) => (row.kind === "supply" ? supplyDisplayLabel(row.supply.supply) : REST_LABEL);
const shareWithoutData = (row: BreakdownRow) =>
  row.kind === "supply" ? toMillionths(row.supply.shareWithoutData) : row.shareWithoutData;
const deviation = (row: BreakdownRow) => (row.kind === "supply" ? toMillionths(row.supply.deviation) : row.deviation);

/** "1 día sin datos", "N días sin datos"; nothing when the supply has data every day. */
const daysWithoutData = (row: BreakdownRow) => {
  if (row.kind !== "supply" || row.supply.daysWithoutData === 0) return null;
  const days = row.supply.daysWithoutData;
  return `${days} ${days === 1 ? "día sin datos" : "días sin datos"}`;
};

const withoutData = (row: BreakdownRow): ReactNode => {
  const days = daysWithoutData(row);
  return (
    <>
      {formatPoints(shareWithoutData(row))}
      {days && (
        <Typography component="span" variant="body2" sx={{ display: "block", color: colors.text.subtle }}>
          {days}
        </Typography>
      )}
    </>
  );
};

/** One label and its figure, under the table. */
const SummaryLine: FC<{ label: string; value: string; warning?: boolean }> = ({ label, value, warning = false }) => (
  <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 2 }}>
    <Typography component="dt" variant="body2" sx={{ color: colors.text.body, fontWeight: 600 }}>
      {label}
    </Typography>
    <Typography
      component="dd"
      variant="body2"
      sx={{
        m: 0,
        fontWeight: 600,
        fontVariantNumeric: "tabular-nums",
        whiteSpace: "nowrap",
        color: warning ? colors.warning.main : colors.text.primary,
      }}
    >
      {value}
    </Typography>
  </Box>
);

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
 * breaks it down. Each supply leads to its own row of the page. The share not
 * registered or not observable and the total sit under the table, as figures
 * that belong to no column. An impossible total keeps its warning (UI-AGR-039).
 */
export const UnattributedProductionSection: FC<UnattributedProductionSectionProps> = ({ share, rowHash, children }) => {
  const rows = breakdownRows(share.supplies);
  const impossible = isImpossibleUnattributedShare(share.unallocated);
  const unregistered = toMillionths(share.unregisteredShare);
  const href = (row: BreakdownRow) => (row.kind === "supply" ? rowHash(row.supply.supply.id) : undefined);
  const fields = (row: BreakdownRow): RecordField[] => [
    { label: "β registrada", value: row.kind === "supply" ? formatBeta(row.supply.registeredBeta) : NO_VALUE },
    { label: "Sin datos", value: withoutData(row) },
    { label: DEVIATION_HEADER, value: formatSignedPoints(deviation(row)) },
  ];

  const summaryLines = (
    <Box component="dl" sx={{ m: 0, display: "flex", flexDirection: "column", gap: 0.75 }}>
      {unregistered !== 0 && (
        <SummaryLine label="Sin registrar o no observable" value={formatSignedPoints(unregistered)} />
      )}
      <SummaryLine
        label="Total (producción no atribuida)"
        value={formatProductionShare(share.unallocated)}
        warning={impossible}
      />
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
      {rows.length > 0 ? (
        <ResponsiveRecordList
          narrow={
            <RecordList
              label="Producción no atribuida por punto"
              items={rows.map((row) => ({
                id: rowKey(row),
                title: rowTitle(row),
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
                secondary: (row) => (row.kind === "supply" ? [row.supply.supply.code] : []),
                width: "34%",
              }}
              columns={[
                {
                  key: "registeredBeta",
                  header: "β registrada",
                  render: (row) => (row.kind === "supply" ? formatBeta(row.supply.registeredBeta) : NO_VALUE),
                  width: "16%",
                },
                { key: "withoutData", header: "Sin datos", render: withoutData, width: "22%" },
                { key: "deviation", header: DEVIATION_HEADER, render: (row) => formatSignedPoints(deviation(row)) },
              ]}
            />
          }
          footer={summaryLines}
        />
      ) : (
        <Box sx={{ ...sxStyles.softPanel, p: 2 }}>{summaryLines}</Box>
      )}
      {children}
    </Box>
  );
};
