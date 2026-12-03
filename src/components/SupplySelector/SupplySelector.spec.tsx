import "@testing-library/jest-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "../../test/renderWithProviders";
import { stubViewport } from "../../test/overlay";
import { buildMemberRecord, buildSupply } from "../../test/fixtures";
import { cascadedValue } from "../../test/cascade";
import { SupplySelector } from "./SupplySelector";

const HOME = buildSupply({ id: "home", name: "Casa", code: "ES0021000000000001AA" });
const GARAGE = buildSupply({ id: "garage", name: "Garaje", code: "ES0021000000000002AA" });
const ALL = "Todos mis puntos";
const FOOTER = "Un punto dado de baja solo tiene datos hasta el día anterior a su fecha de baja.";
/** A supply that left its community on 15 July 2026 (#474). */
const LEFT = buildSupply({ id: "left", name: "Almacén", code: "ES0021000000000005AA", enabled: false, statusEffectiveDate: "2026-07-15" });
const LEFT_STATUS = "De baja desde el 15/07/2026";

function renderSelector(showAll?: boolean) {
  renderWithProviders(
    <SupplySelector supplies={[HOME, GARAGE]} selected={HOME} onSelect={() => {}} {...(showAll === undefined ? {} : { showAll })} />,
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("SupplySelector's all-supplies option (#432)", () => {
  describe("from sm up, a dropdown", () => {
    const optionLabels = async () => {
      await userEvent.click(screen.getByRole("combobox", { name: "Punto de suministro" }));
      return within(screen.getByRole("listbox")).getAllByRole("option").map((option) => option.textContent);
    };

    it("offers Todos mis puntos by default", async () => {
      stubViewport(1024);
      renderSelector();

      expect(await optionLabels()).toEqual([ALL, "Casa · ES0021000000000001AA", "Garaje · ES0021000000000002AA"]);
    });

    it("leaves it out with showAll={false}, and nothing else", async () => {
      stubViewport(1024);
      renderSelector(false);

      expect(await optionLabels()).toEqual(["Casa · ES0021000000000001AA", "Garaje · ES0021000000000002AA"]);
    });
  });

  describe("below sm, a bottom sheet", () => {
    const optionLabels = async () => {
      await userEvent.click(screen.getByRole("button", { name: /^Punto de suministro/ }));
      const sheet = screen.getByRole("dialog", { name: "Punto de suministro" });
      return within(sheet).getAllByRole("radio").map((radio) => radio.closest("label")!.textContent);
    };

    it("offers Todos mis puntos by default", async () => {
      stubViewport(390);
      renderSelector();

      expect(await optionLabels()).toEqual([ALL, "Casa · ES0021000000000001AA", "Garaje · ES0021000000000002AA"]);
    });

    it("leaves it out with showAll={false}, and nothing else", async () => {
      stubViewport(390);
      renderSelector(false);

      expect(await optionLabels()).toEqual(["Casa · ES0021000000000001AA", "Garaje · ES0021000000000002AA"]);
    });
  });
});

describe("SupplySelector's two-line supplies (#432)", () => {
  const LONG_NAME = "Nave industrial del polígono de La Charluca, parcela catorce";
  const OWNER = "Lucía Martínez Soler";
  const LONG = buildSupply({ id: "long", name: LONG_NAME, code: "ES0021000000000003AA" });
  const MEMBERS = buildSupply({
    id: "members",
    name: "Casa de Lucía",
    code: "ES0021000000000009AA",
    ownerRecord: buildMemberRecord({ fullName: OWNER }),
  });

  /** The two lines of a supply's content: the element holding its name, and the one holding its CUPS. */
  function lines(scope: HTMLElement, name: string, code: string) {
    const first = within(scope).getByText(name);
    const second = within(scope).getByText(code).parentElement!;
    return { first, second };
  }

  function renderSheet(props: { selected?: typeof HOME | null; viewed?: typeof HOME | null; showAll?: boolean } = {}) {
    stubViewport(390);
    renderWithProviders(
      <SupplySelector
        supplies={[HOME, LONG]}
        selected={props.selected === undefined ? HOME : props.selected}
        viewed={props.viewed ?? null}
        onSelect={() => {}}
        showAll={props.showAll}
      />,
    );
  }

  it("UI-HIS-001 shows an own supply's name on one line and its CUPS, in mono, on the next", () => {
    renderSheet();
    const trigger = screen.getByRole("button", { name: /^Punto de suministro/ });

    const { first, second } = lines(trigger, "Casa", HOME.code);
    expect(first).not.toContainElement(within(trigger).getByText(HOME.code));
    expect(second).toHaveTextContent(new RegExp(`^· ${HOME.code}$`));
    expect(cascadedValue(within(trigger).getByText(HOME.code), "font-family")).toMatch(/monospace/);
    expect(trigger).toHaveAccessibleName(`Punto de suministro Casa · ${HOME.code}`);
  });

  it("UI-HIS-001 shows the viewed supply's owner on its second line, after the CUPS", async () => {
    renderSheet({ selected: MEMBERS, viewed: MEMBERS });
    const trigger = screen.getByRole("button", { name: /^Punto de suministro/ });

    const { first, second } = lines(trigger, "Casa de Lucía", MEMBERS.code);
    expect(first).not.toHaveTextContent(OWNER);
    expect(second).toHaveTextContent(`${MEMBERS.code} · de ${OWNER}`);
    expect(trigger).toHaveAccessibleName(`Punto de suministro Casa de Lucía · ${MEMBERS.code} · de ${OWNER}`);

    await userEvent.click(trigger);
    const option = within(screen.getByRole("dialog", { name: "Punto de suministro" })).getByRole("radio", { name: /Casa de Lucía/ });
    expect(option.closest("label")).toHaveTextContent(`Casa de Lucía · ${MEMBERS.code} · de ${OWNER}`);
  });

  it("UI-HIS-001 keeps Todos mis puntos on a single line", () => {
    renderSheet({ selected: null });
    const trigger = screen.getByRole("button", { name: /^Punto de suministro/ });

    expect(trigger).toHaveTextContent(/^Todos mis puntos$/);
    expect(within(trigger).queryAllByText(/ES0021/)).toHaveLength(0);
  });

  it("UI-HIS-001 never truncates a long name: all of it is there, wrapping, with no ellipsis", async () => {
    stubViewport(1024);
    renderWithProviders(<SupplySelector supplies={[HOME, LONG]} selected={LONG} onSelect={() => {}} />);
    const field = screen.getByRole("combobox", { name: "Punto de suministro" });

    expect(LONG_NAME).toHaveLength(60);
    const name = within(field).getByText(LONG_NAME);
    expect(name).not.toHaveClass("MuiTypography-noWrap");
    expect(cascadedValue(name, "white-space")).toBe("normal");
    expect(cascadedValue(field, "white-space")).toBe("normal");
    expect(cascadedValue(name, "text-overflow")).not.toBe("ellipsis");

    await userEvent.click(field);
    const option = within(screen.getByRole("listbox")).getByRole("option", { name: new RegExp(LONG_NAME) });
    expect(within(option).getByText(LONG_NAME)).not.toHaveClass("MuiTypography-noWrap");
  });
});

describe("SupplySelector's supplies that left their community (#474)", () => {
  const LONG_NAME = "Nave industrial del polígono de La Charluca, parcela catorce";
  const LONG_LEFT = buildSupply({ id: "long-left", name: LONG_NAME, code: "ES0021000000000006AA", enabled: false, statusEffectiveDate: "2026-07-15" });

  it.each([
    ["from sm up, a dropdown", 1024],
    ["below sm, a bottom sheet", 390],
  ])("UI-HIS-001 tags a disabled supply with its status on its first line, %s", async (_case, width) => {
    stubViewport(width);
    renderWithProviders(<SupplySelector supplies={[HOME, LEFT]} selected={LEFT} onSelect={() => {}} />);
    const field = width === 1024 ? screen.getByRole("combobox", { name: "Punto de suministro" }) : screen.getByRole("button", { name: /^Punto de suministro/ });

    const name = within(field).getByText("Almacén");
    const status = within(field).getByText(LEFT_STATUS);
    // The status shares the name's line, not the CUPS's.
    expect(name.parentElement).toContainElement(status);
    expect(name.parentElement).not.toContainElement(within(field).getByText(LEFT.code));
    expect(within(field).queryByText(/Dado de baja/)).not.toBeInTheDocument();

    await userEvent.click(field);
    const options = width === 1024
      ? within(screen.getByRole("listbox")).getAllByRole("option").map((option) => option.textContent)
      : within(screen.getByRole("dialog", { name: "Punto de suministro" }))
          .getAllByRole("radio")
          .map((radio) => radio.closest("label")!.textContent);
    expect(options).toEqual([ALL, `Casa · ${HOME.code}`, `Almacén${LEFT_STATUS} · ${LEFT.code}`]);
  });

  it.each([
    ["from sm up, a dropdown", 1024],
    ["below sm, a bottom sheet", 390],
  ])("UI-HIS-001 AC7 never cuts a long name nor its status, %s", async (_case, width) => {
    stubViewport(width);
    renderWithProviders(<SupplySelector supplies={[HOME, LONG_LEFT]} selected={LONG_LEFT} onSelect={() => {}} />);
    const field = width === 1024 ? screen.getByRole("combobox", { name: "Punto de suministro" }) : screen.getByRole("button", { name: /^Punto de suministro/ });

    await userEvent.click(field);
    const option =
      width === 1024
        ? within(screen.getByRole("listbox")).getByRole("option", { name: new RegExp(LONG_NAME) })
        : within(screen.getByRole("dialog", { name: "Punto de suministro" })).getByRole("radio", { name: new RegExp(LONG_NAME) }).closest("label")!;
    for (const scope of [field, option as HTMLElement]) {
      const name = within(scope).getByText(LONG_NAME);
      expect(cascadedValue(name, "white-space")).toBe("normal");
      expect(cascadedValue(name, "text-overflow")).not.toBe("ellipsis");
      const status = within(scope).getByText(LEFT_STATUS);
      expect(cascadedValue(status, "white-space")).toBe("normal");
      expect(cascadedValue(status, "text-overflow")).not.toBe("ellipsis");
      expect(cascadedValue(status.parentElement!, "height")).toBe("auto");
    }
  });

  describe.each([
    ["from sm up, a dropdown", 1024],
    ["below sm, a bottom sheet", 390],
  ])("%s", (_case, width) => {
    it("UI-HIS-001 AC2 says a disabled supply has data only until its exit when one is listed", () => {
      stubViewport(width);
      renderWithProviders(<SupplySelector supplies={[HOME, LEFT]} selected={null} onSelect={() => {}} />);

      expect(screen.getByText(FOOTER)).toBeInTheDocument();
    });

    it("UI-HIS-001 AC2 shows no footer when every listed supply is enabled", () => {
      stubViewport(width);
      renderWithProviders(<SupplySelector supplies={[HOME, GARAGE]} selected={null} onSelect={() => {}} />);

      expect(screen.queryByText(FOOTER)).not.toBeInTheDocument();
      expect(screen.queryByText(/Solo aparecen/)).not.toBeInTheDocument();
    });

    it("UI-HIS-001 shows the footer for a disabled viewed supply, even to a caller who owns none", () => {
      stubViewport(width);
      renderWithProviders(<SupplySelector supplies={[]} selected={LEFT} viewed={LEFT} onSelect={() => {}} />);

      expect(screen.getByText(FOOTER)).toBeInTheDocument();
    });
  });

  it("UI-HIS-001 describes the bottom sheet's button by the footer only when there is one", () => {
    stubViewport(390);
    const { unmount } = renderWithProviders(<SupplySelector supplies={[HOME, LEFT]} selected={null} onSelect={() => {}} />);
    expect(screen.getByRole("button", { name: /^Punto de suministro/ })).toHaveAccessibleDescription(FOOTER);
    unmount();

    renderWithProviders(<SupplySelector supplies={[HOME, GARAGE]} selected={null} onSelect={() => {}} />);
    expect(screen.getByRole("button", { name: /^Punto de suministro/ })).not.toHaveAttribute("aria-describedby");
  });
});
