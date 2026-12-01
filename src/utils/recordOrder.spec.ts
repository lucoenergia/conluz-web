import { describe, expect, it } from "vitest";
import { compareBy, sortedCopy } from "./recordOrder";

type Row = { id: string; name: string; code: string | null };

const row = (id: string, name: string, code: string | null = null): Row => ({ id, name, code });
const byNameThenCode = compareBy<Row>((r) => [r.name, r.code], (r) => r.id);
const ids = (rows: Row[]) => rows.map((r) => r.id);

describe("the order of a records list", () => {
  it("UI-LST-006 compares text as a Spanish reader does, case and accents aside", () => {
    const rows = [row("z", "Zoe Sanz"), row("a", "alberto Gil"), row("n", "Ángela Ruiz")];

    expect(sortedCopy(rows, byNameThenCode).map((r) => r.name)).toEqual(["alberto Gil", "Ángela Ruiz", "Zoe Sanz"]);
  });

  it("UI-LST-006 places ñ after n", () => {
    const rows = [row("1", "Ñuñez"), row("2", "Oliva"), row("3", "Nuñez")];

    expect(sortedCopy(rows, byNameThenCode).map((r) => r.name)).toEqual(["Nuñez", "Ñuñez", "Oliva"]);
  });

  it("UI-LST-006 breaks a tie on the first key with the second", () => {
    const rows = [row("1", "Casa", "B"), row("2", "casa", "C"), row("3", "Casa", "A")];

    expect(ids(sortedCopy(rows, byNameThenCode))).toEqual(["3", "1", "2"]);
  });

  it("UI-LST-006 puts a null, empty or blank tie-break value after any present one", () => {
    const rows = [row("1", "Casa", null), row("2", "Casa", "Z"), row("3", "Casa", ""), row("4", "Casa", "A"), row("5", "Casa", "  ")];

    // The absent ones tie with each other, so their id orders them.
    expect(ids(sortedCopy(rows, byNameThenCode))).toEqual(["4", "2", "1", "3", "5"]);
  });

  it("UI-LST-006 breaks any remaining tie with the record's id, so the order is total", () => {
    const rows = [row("b2", "Casa", null), row("a1", "CASA", ""), row("c3", "casa", null)];

    expect(ids(sortedCopy(rows, byNameThenCode))).toEqual(["a1", "b2", "c3"]);
    expect(ids(sortedCopy([rows[2], rows[0], rows[1]], byNameThenCode))).toEqual(["a1", "b2", "c3"]);
  });

  it("UI-LST-006 returns a sorted copy and leaves the rows it was given untouched", () => {
    const rows = Object.freeze([row("z", "Zoe Sanz"), row("a", "alberto Gil"), row("n", "Ángela Ruiz")]);
    const before = [...rows];

    const sorted = sortedCopy(rows, byNameThenCode);

    expect(sorted).not.toBe(rows);
    expect(rows).toEqual(before);
  });
});
