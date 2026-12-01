import { createElement, type ReactNode } from "react";
import { colors } from "../../theme/tokens";
import { formatEuros, formatKilowattHours } from "../../utils/formatEnergyFigures";
import { MEASURED_ZERO_KWH_TEXT, type EvolutionSlot, type SlotState } from "./evolutionSeries";
import { StateMark, type StateMarkKind } from "./StateMark";

// The values, types and functions EnergyEvolutionRows, SavingsEvolutionRows and
// their shared parts (evolutionRowParts.tsx) read.

export const VALUE_WIDTH = { energy: 44, savings: 60 } as const;
export const GAP_TEXT = "Sin datos";

export const share = (value: number | null, scaleEnd: number) => `${Math.min(Math.max((value ?? 0) / scaleEnd, 0), 1) * 100}%`;

/** What a row reads from a slot: the evolution card's slots carry it, and so can any other chart's. */
export type RowSlot<K extends string = string> = Pick<
  EvolutionSlot<K>,
  "key" | "name" | "rowLabel" | "startsMonthOrYear" | "endsWeek" | "state" | "values" | "total" | "savingsEur" | "savingsZero"
>;

export type PartialState = Extract<SlotState, { kind: "partial" }>;

/** How a list's rows mark their states. Each default is what the evolution card draws. */
export interface RowMarks {
  /** What a gap reads beside its ring. "Sin datos" by default. */
  gapText?: string;
  /** What follows a partial slot's bar. The asterisk by default. */
  partialMark?: (state: PartialState) => ReactNode;
}

/** A mark some rows carry, such as the member home's best hours: never colour alone. */
export interface RowMark<S> {
  applies: (slot: S) => boolean;
  /** Drawn after the row's label, hidden from assistive technology: `text` says the same. */
  icon: ReactNode;
  /** Appended to the row's name: "8 h: …, mejor hora". */
  text: string;
  /** The row's background. */
  tint: string;
}

export const asterisk = () => createElement(StateMark, { kind: "asterisk" });

export const rowSx = (slot: RowSlot) =>
  ({
    display: "flex",
    alignItems: "center",
    gap: 1,
    py: 0.5,
    borderBottom: slot.endsWeek ? `1px solid ${colors.divider}` : "none",
  }) as const;

/** The evolution card's bar marks: a measured zero's dot before the first bar, none on the others. */
export const defaultBarMark = (slot: RowSlot, groupIndex: number): StateMarkKind | null =>
  groupIndex === 0 && slot.state.kind === "measuredZero" ? "dot" : null;

/** The row's name: its date and its first group's total, in words a screen reader reads as one. */
export function energyRowName(slot: RowSlot): string {
  if (slot.state.kind === "gap" || slot.total === null) return `${slot.name}: ${GAP_TEXT.toLowerCase()}`;
  const value = slot.state.kind === "measuredZero" ? MEASURED_ZERO_KWH_TEXT : formatKilowattHours(slot.total);
  return slot.state.kind === "partial" ? `${slot.name}: ${value}, datos parciales` : `${slot.name}: ${value}`;
}

/** The savings row's name: its date and its amount. */
export function savingsRowName(slot: RowSlot): string {
  if (slot.state.kind === "gap" || slot.savingsEur === null) return `${slot.name}: ${GAP_TEXT.toLowerCase()}`;
  return slot.state.kind === "partial"
    ? `${slot.name}: ${formatEuros(slot.savingsEur)}, datos parciales`
    : `${slot.name}: ${formatEuros(slot.savingsEur)}`;
}
