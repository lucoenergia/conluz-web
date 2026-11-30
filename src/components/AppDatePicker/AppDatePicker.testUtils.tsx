import { useState } from "react";
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi } from "vitest";
import { renderWithProviders } from "../../test/renderWithProviders";
import { AppDatePicker, type AppDatePickerProps } from "./AppDatePicker";

/**
 * The shared date picker under a controlled parent, for its specs: every
 * value it reports and every error it raises is recorded.
 */

export const LABEL = "Fecha de aplicación";

export function renderPicker(initial: string | null, props: Partial<AppDatePickerProps> = {}) {
  const onChange = vi.fn();
  const onError = vi.fn();
  let setValue: (value: string | null) => void = () => {};
  const Parent = () => {
    const [value, set] = useState(initial);
    setValue = set;
    return (
      <AppDatePicker
        label={LABEL}
        value={value}
        onChange={(next) => {
          onChange(next);
          set(next);
        }}
        onError={onError}
        {...props}
      />
    );
  };
  renderWithProviders(<Parent />);
  return { onChange, onError, setValue: (value: string | null) => setValue(value) };
}

/** The field's sections as shown: ["01", "03", "2026"], or the placeholders. */
export const sections = () =>
  within(screen.getByRole("group", { name: LABEL }))
    .getAllByRole("spinbutton")
    .map((section) => section.textContent);

/** Types "dd/mm/yyyy" into the field, section by section. */
export async function typeDay(day: string) {
  const user = userEvent.setup({ delay: null });
  await user.click(within(screen.getByRole("group", { name: LABEL })).getByRole("spinbutton", { name: "Dia" }));
  for (const part of day.split("/")) await user.keyboard(part);
}
