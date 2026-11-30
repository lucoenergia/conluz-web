import "@testing-library/jest-dom";
import { act, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { renderPicker, sections, typeDay } from "./AppDatePicker.testUtils";

describe("AppDatePicker takes and returns a local date (#461)", () => {
  it("UI-FMT-006 shows the day a \"YYYY-MM-DD\" value names", () => {
    renderPicker("2026-03-01");

    expect(sections()).toEqual(["01", "03", "2026"]);
  });

  it("UI-FMT-006 reports a typed day as \"YYYY-MM-DD\"", async () => {
    const { onChange } = renderPicker(null);

    await typeDay("01/03/2026");

    expect(onChange).toHaveBeenLastCalledWith("2026-03-01");
  });

  it("UI-FMT-006 reports nothing while a day is still being typed into an empty field", async () => {
    const { onChange } = renderPicker(null);

    await typeDay("01/03");

    expect(onChange).not.toHaveBeenCalled();
    expect(sections()).toEqual(["01", "03", "AAAA"]);
  });

  it("UI-FMT-006 reports a day that does not exist, 31/02/2026, as no day", async () => {
    const { onChange } = renderPicker(null);

    await typeDay("31/02/2026");

    expect(onChange).toHaveBeenLastCalledWith(null);
    expect(onChange).not.toHaveBeenCalledWith(expect.stringMatching(/^2026-/));
  });

  it("UI-FMT-006 reports a day erased from the field as null", async () => {
    const { onChange } = renderPicker("2026-03-01");
    const user = userEvent.setup({ delay: null });

    await user.click(screen.getByRole("spinbutton", { name: "Año" }));
    await user.keyboard("{Backspace}");

    expect(onChange).toHaveBeenLastCalledWith(null);
    expect(sections()).toEqual(["01", "03", "AAAA"]);
  });

  it("UI-FMT-006 follows a day the parent sets", () => {
    const { setValue } = renderPicker("2026-03-01");

    act(() => setValue("2025-12-31"));

    expect(sections()).toEqual(["31", "12", "2025"]);
  });

  it("UI-FMT-006 empties when the parent clears a day it held", () => {
    const { setValue } = renderPicker("2026-03-01");

    act(() => setValue(null));

    expect(sections()).toEqual(["DD", "MM", "AAAA"]);
  });

  it("UI-FMT-006 has no upper bound without disableFuture", async () => {
    const { onChange, onError } = renderPicker(null);

    await typeDay("01/01/2099");

    expect(onChange).toHaveBeenLastCalledWith("2099-01-01");
    expect(onError).not.toHaveBeenCalledWith("maxDate");
  });
});
