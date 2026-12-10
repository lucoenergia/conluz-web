import "@testing-library/jest-dom";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { renderWithProviders } from "../../test/renderWithProviders";
import { InfoHint } from "./InfoHint";

const TEXT = "El coeficiente del punto en este acuerdo.";

const renderHint = () =>
  renderWithProviders(
    <>
      <InfoHint field="β registrada" text={TEXT} />
      <p>Fuera</p>
    </>,
  );

const button = () => screen.getByRole("button", { name: "Qué es β registrada" });

describe("InfoHint", () => {
  it("is a button named after the field it explains, closed at first", () => {
    renderHint();

    expect(button()).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByText(TEXT)).not.toBeInTheDocument();
  });

  it("opens its explanation in place on click, and closes on a second click", async () => {
    const user = userEvent.setup();
    renderHint();

    await user.click(button());

    expect(button()).toHaveAttribute("aria-expanded", "true");
    expect(document.getElementById(button().getAttribute("aria-controls")!)).toHaveTextContent(TEXT);

    await user.click(button());

    expect(button()).toHaveAttribute("aria-expanded", "false");
  });

  it("opens on keyboard activation, with Enter and with Space", async () => {
    const user = userEvent.setup();
    renderHint();

    await user.tab();
    expect(button()).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(button()).toHaveAttribute("aria-expanded", "true");

    await user.keyboard(" ");
    expect(button()).toHaveAttribute("aria-expanded", "false");
    await user.keyboard(" ");
    expect(button()).toHaveAttribute("aria-expanded", "true");
  });

  it("closes with Escape and gives focus back to its button", async () => {
    const user = userEvent.setup();
    renderHint();
    await user.click(button());

    await user.keyboard("{Escape}");

    expect(button()).toHaveAttribute("aria-expanded", "false");
    expect(button()).toHaveFocus();
  });

  it("closes on a click outside", async () => {
    const user = userEvent.setup();
    renderHint();
    await user.click(button());

    await user.click(screen.getByText("Fuera"));

    expect(button()).toHaveAttribute("aria-expanded", "false");
  });

  it("announces its text once, through a polite region that is in place, empty, before it opens", async () => {
    const user = userEvent.setup();
    renderHint();
    const region = screen.getByRole("status");
    expect(region).toHaveAttribute("aria-live", "polite");
    expect(region).toHaveTextContent(/^$/);

    await user.click(button());

    expect(screen.getByRole("status")).toBe(region);
    expect(region).toHaveTextContent(TEXT);
    expect(button()).not.toHaveAttribute("aria-describedby");
  });
});
