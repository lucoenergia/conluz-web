import type { ReactNode } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Checkbox, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography } from "@mui/material";
import { DRAFT_ROWS, PUBLISHED_APPLYING_ROWS, SUPERSEDED_ROWS } from "../../design-system/fixtures/sharingAgreements";
import { colors } from "../../theme/tokens";
import { SharingAgreementCoefficientTableRow } from "./SharingAgreementCoefficientTableRow";

const NOMINAL_KW = 45.6;
const noop = () => {};

const Th = ({ children, align }: { children?: ReactNode; align?: "right" }) => (
  <TableCell align={align}>
    {children && (
      <Typography variant="subtitle2" sx={{ fontWeight: 600, color: "secondary.main" }}>
        {children}
      </Typography>
    )}
  </TableCell>
);

/** Mirrors the desktop table of SharingAgreementCoefficientSet, which the rows render in. */
const CoefficientTable = ({
  coefficientHeader,
  powerHeader = "Potencia asignada",
  showStateColumns = true,
  selection = false,
  editing = false,
  actions = false,
  children,
}: {
  coefficientHeader: string;
  powerHeader?: string;
  showStateColumns?: boolean;
  selection?: boolean;
  editing?: boolean;
  actions?: boolean;
  children: ReactNode;
}) => (
  <TableContainer>
    <Table size="small">
      <TableHead>
        <TableRow sx={{ backgroundColor: colors.background.surface }}>
          {selection && (
            <TableCell padding="checkbox">
              <Checkbox inputProps={{ "aria-label": "Seleccionar todas las filas visibles" }} />
            </TableCell>
          )}
          <Th>Punto</Th>
          <Th>CUPS</Th>
          <Th align="right">{coefficientHeader}</Th>
          <Th align="right">{powerHeader}</Th>
          {showStateColumns && <Th>Estado de aplicación</Th>}
          {showStateColumns && <Th>Estado de fin</Th>}
          {editing && <TableCell />}
          {actions && <TableCell padding="checkbox" />}
        </TableRow>
      </TableHead>
      <TableBody>{children}</TableBody>
    </Table>
  </TableContainer>
);

const meta = {
  title: "Sharing agreements/SharingAgreementCoefficientTableRow",
  component: SharingAgreementCoefficientTableRow,
  args: { coefficient: PUBLISHED_APPLYING_ROWS[0], nominalPowerKW: NOMINAL_KW },
} satisfies Meta<typeof SharingAgreementCoefficientTableRow>;

export default meta;
type Story = StoryObj<typeof meta>;

export const PublishedApplying: Story = {
  tags: ["design-sync"],
  render: (args) => (
    <CoefficientTable coefficientHeader="Coeficiente (%)" actions>
      {PUBLISHED_APPLYING_ROWS.map((row) => (
        <SharingAgreementCoefficientTableRow {...args} key={row.coefficientId} coefficient={row} showActionsColumn showHistoryAction onOpenActionsMenu={noop} />
      ))}
    </CoefficientTable>
  ),
};

export const DraftComparedWithInForce: Story = {
  tags: ["design-sync"],
  render: (args) => (
    <CoefficientTable coefficientHeader="Coeficiente" showStateColumns={false} actions>
      {DRAFT_ROWS.map(({ row, comparison }) => (
        <SharingAgreementCoefficientTableRow
          {...args}
          key={row.coefficientId}
          coefficient={row}
          isDraft
          showStateColumns={false}
          comparison={comparison}
          showActionsColumn
          showHistoryAction
          onOpenActionsMenu={noop}
        />
      ))}
    </CoefficientTable>
  ),
};

const EDIT_INPUTS = ["25,0000", "20", "17,5", ""];
const EDIT_VALUES = [0.25, 0.2, 0.175, undefined];

export const DraftEditingPercentage: Story = {
  tags: ["design-sync"],
  render: (args) => (
    <CoefficientTable coefficientHeader="Coeficiente" showStateColumns={false} editing>
      {DRAFT_ROWS.map(({ row, comparison }, i) => (
        <SharingAgreementCoefficientTableRow
          {...args}
          key={row.coefficientId}
          coefficient={row}
          isDraft
          isEditing
          inputUnit="percentage"
          coefficientInput={EDIT_INPUTS[i]}
          editedValue={EDIT_VALUES[i]}
          onCoefficientChange={noop}
          onRemove={noop}
          onRevert={i === 2 ? noop : undefined}
          showStateColumns={false}
          comparison={comparison}
        />
      ))}
    </CoefficientTable>
  ),
};

const KW_INPUTS = ["11,40", "9,12", "52"];
const KW_VALUES = [0.25, 0.2, 52 / NOMINAL_KW];

export const DraftEditingKilowatts: Story = {
  tags: ["design-sync"],
  render: (args) => (
    <CoefficientTable coefficientHeader="Potencia (kW)" powerHeader="% equivalente" showStateColumns={false} editing>
      {DRAFT_ROWS.slice(0, 3).map(({ row, comparison }, i) => (
        <SharingAgreementCoefficientTableRow
          {...args}
          key={row.coefficientId}
          coefficient={row}
          isDraft
          isEditing
          inputUnit="kw"
          coefficientInput={KW_INPUTS[i]}
          editedValue={KW_VALUES[i]}
          onCoefficientChange={noop}
          onRemove={noop}
          showStateColumns={false}
          comparison={comparison}
        />
      ))}
    </CoefficientTable>
  ),
};

export const SupersededClosed: Story = {
  tags: ["design-sync"],
  args: { nominalPowerKW: 40 },
  render: (args) => (
    <CoefficientTable coefficientHeader="Coeficiente (%)" actions>
      {SUPERSEDED_ROWS.map((row) => (
        <SharingAgreementCoefficientTableRow {...args} key={row.coefficientId} coefficient={row} showActionsColumn showHistoryAction onOpenActionsMenu={noop} />
      ))}
    </CoefficientTable>
  ),
};
