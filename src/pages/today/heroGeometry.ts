/**
 * The energy-flow hero's geometry, on the base canvas every coordinate is drawn on and that is
 * scaled to the hero's width. Pure, so the static drawing and the animation read the same numbers.
 */

export const WIDTH = 340;
export const HEIGHT = 316;
export const CENTER_X = 170;
export const PLANT_Y = 52;
export const SUPPLY_Y = 250;
export const NODE_RADIUS = 28;
const GAP = 6;
export const CONDUIT_START = PLANT_Y + NODE_RADIUS + GAP;
export const CONDUIT_END = SUPPLY_Y - NODE_RADIUS - GAP;
const CHEVRON_SPACING = 26;
const CHEVRON_MIN_THICKNESS = 7;
export const DASHED_WIDTH = 2;
export const DASH = "4 6";
/** The dashed conduit's arrowhead: a fixed size, whatever the thickness. */
export const DASHED_ARROWHEAD = { length: 7, halfWidth: 4.5 } as const;

/** The arrowhead at "Tu punto" for a conduit `thickness` px thick. */
export function arrowheadSize(thickness: number): { length: number; halfWidth: number } {
  return { length: Math.max(9, 1.2 * thickness), halfWidth: Math.max(6, 0.9 * thickness) };
}

/** The arrowhead's polygon points: its base `length` above the conduit's end, its tip at it. */
export function arrowheadPoints(length: number, halfWidth: number): string {
  return `${CENTER_X - halfWidth},${CONDUIT_END - length} ${CENTER_X + halfWidth},${CONDUIT_END - length} ${CENTER_X},${CONDUIT_END}`;
}

/** Where the solid conduit's line stops: at the start of its arrowhead. */
export function conduitLineEnd(thickness: number): number {
  return CONDUIT_END - arrowheadSize(thickness).length;
}

/** Half the width of a chevron drawn on a conduit `thickness` px thick. */
export function chevronHalfWidth(thickness: number): number {
  return Math.min(4.5, Math.max(2.5, 0.32 * thickness));
}

/** The chevrons' tips along the conduit, every 26 px; none below 7 px of thickness. */
export function chevronPositions(thickness: number): number[] {
  const positions: number[] = [];
  if (thickness < CHEVRON_MIN_THICKNESS) return positions;
  const last = conduitLineEnd(thickness) - chevronHalfWidth(thickness);
  for (let y = CONDUIT_START + CHEVRON_SPACING / 2; y <= last; y += CHEVRON_SPACING) positions.push(y);
  return positions;
}
