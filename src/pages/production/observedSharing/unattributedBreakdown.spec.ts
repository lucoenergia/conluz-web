import { describe, expect, test } from "vitest";
import { buildSupplyReference, buildUnallocatedShare, buildUnallocatedSupply } from "../../../test/fixtures";
import { toMillionths } from "./observedSharingFormat";
import { breakdownTotals } from "./unattributedBreakdown";

const point = (id: string) => buildSupplyReference({ id, code: `TEST-CUPS-${id}` });

describe("breakdownTotals", () => {
  test("UI-AGR-051: sums each column over every supply and adds the share not registered, so Aporte is the unattributed production", () => {
    // As the backend adds it up: 0,03 + 0,0008 without data, deviations −0,011 + 0,008 − 0,002 − 0,0008, 0,015 not registered.
    const share = buildUnallocatedShare({
      unregisteredShare: 0.015,
      supplies: [
        buildUnallocatedSupply({ supply: point("01"), registeredBeta: 0.233333, shareWithoutData: 0.03, deviation: -0.011 }),
        buildUnallocatedSupply({ supply: point("02"), registeredBeta: 0.05, deviation: 0.008 }),
        buildUnallocatedSupply({ supply: point("03"), deviation: -0.002 }),
        buildUnallocatedSupply({ supply: point("04"), shareWithoutData: 0.0004, deviation: -0.0004 }),
        buildUnallocatedSupply({ supply: point("05"), shareWithoutData: 0.0004, deviation: -0.0004 }),
      ],
    });

    expect(breakdownTotals(share)).toEqual({ withoutData: 30_800, lacked: 5_800, unregistered: 15_000, contribution: 51_600 });
    expect(breakdownTotals(share).contribution).toBe(toMillionths(share.unallocated));
  });

  test("UI-AGR-051: reverses each deviation's sign: a supply that received more lacked less", () => {
    const share = buildUnallocatedShare({
      supplies: [
        buildUnallocatedSupply({ supply: point("01"), deviation: 0.008 }),
        buildUnallocatedSupply({ supply: point("02"), deviation: -0.003 }),
      ],
    });

    expect(breakdownTotals(share)).toMatchObject({ withoutData: 0, lacked: -5_000, unregistered: 0, contribution: -5_000 });
  });
});
