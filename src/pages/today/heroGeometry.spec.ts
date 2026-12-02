import { describe, expect, it } from "vitest";
import {
  CONDUIT_END,
  CONDUIT_START,
  arrowheadPoints,
  arrowheadSize,
  chevronHalfWidth,
  chevronPositions,
  conduitLineEnd,
} from "./heroGeometry";

describe("heroGeometry", () => {
  it("UI-TDY-006 runs the conduit between the two nodes, 6 px clear of each", () => {
    expect(CONDUIT_START).toBe(86);
    expect(CONDUIT_END).toBe(216);
  });

  it("UI-TDY-006 sizes the arrowhead from the thickness, with a floor for thin conduits", () => {
    expect(arrowheadSize(3)).toEqual({ length: 9, halfWidth: 6 });
    expect(arrowheadSize(14).length).toBeCloseTo(16.8, 10);
    expect(arrowheadSize(14).halfWidth).toBeCloseTo(12.6, 10);
    expect(arrowheadPoints(9, 6)).toBe("164,207 176,207 170,216");
  });

  it("UI-TDY-006 stops the line where the arrowhead starts", () => {
    expect(conduitLineEnd(3)).toBe(207);
    expect(conduitLineEnd(14)).toBeCloseTo(199.2, 10);
  });

  it("UI-TDY-006 draws chevrons from 7 px of thickness, every 26 px, short of the arrowhead", () => {
    expect(chevronPositions(6.2)).toEqual([]);
    expect(chevronPositions(8.07)).toEqual([99, 125, 151, 177, 203]);
    expect(chevronHalfWidth(3)).toBe(2.5);
    expect(chevronHalfWidth(14)).toBeCloseTo(4.48, 10);
    expect(chevronHalfWidth(20)).toBe(4.5);
  });
});
