/** A value a records list is ordered by; null, undefined or blank means absent. */
export type SortKey = string | null | undefined;

// Created once: building a collator per comparison is the expensive part.
const collator = new Intl.Collator("es", { sensitivity: "base" });

const isAbsent = (key: SortKey): key is null | undefined => key == null || key.trim() === "";

function compareKeys(a: SortKey, b: SortKey): number {
  const absentA = isAbsent(a);
  const absentB = isAbsent(b);
  if (absentA || absentB) return Number(absentA) - Number(absentB);
  return collator.compare(a!, b!);
}

/**
 * The order of a records list (UI-LST-006): by each key in turn, as a Spanish
 * reader looks a name up (case and accents aside), an absent value after any
 * present one, and the record's id last, so no two records tie and the order
 * holds from one load to the next. The id compares by code unit: it is an
 * identifier, not text a reader scans.
 */
export function compareBy<T>(keys: (item: T) => readonly SortKey[], id: (item: T) => string) {
  return (a: T, b: T): number => {
    const keysA = keys(a);
    const keysB = keys(b);
    for (let i = 0; i < keysA.length; i++) {
      const order = compareKeys(keysA[i], keysB[i]);
      if (order !== 0) return order;
    }
    const idA = id(a);
    const idB = id(b);
    return idA < idB ? -1 : idA > idB ? 1 : 0;
  };
}

/** `rows` in `compare`'s order, as a copy: the rows are often the query cache's own. */
export function sortedCopy<T>(rows: readonly T[], compare: (a: T, b: T) => number): T[] {
  return rows.slice().sort(compare);
}
