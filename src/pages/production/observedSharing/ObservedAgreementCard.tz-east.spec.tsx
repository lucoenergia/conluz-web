import "@testing-library/jest-dom";
import { describe, expect, it } from "vitest";
import { screen } from "@testing-library/react";
import { renderWithProviders } from "../../../test/renderWithProviders";
import { expectEastDeviceTimeZone } from "../../../test/deviceTimeZone";
import { buildObservationSummary } from "../../../test/fixtures";
import { ObservedAgreementCard } from "./ObservedAgreementCard";

// Runs in the `app-time-zone-east` Vitest project, as a device in Kiritimati, ahead of Madrid. A
// local date names a day, so no time zone may move it.

describe("the legal activation date shows the day it names, wherever the device is", () => {
  it("UI-AGR-050 a card shows a legal activation date of 2025-01-01 as 01/01/2025", () => {
    expectEastDeviceTimeZone();
    renderWithProviders(
      <ObservedAgreementCard
        plantId="plant-1"
        summary={buildObservationSummary({ distributorFileSentOn: "2024-11-12", legalActivationDate: "2025-01-01" })}
      />,
    );

    expect(screen.getByText("Fichero enviado el 12/11/2024 · Activación legal el 01/01/2025")).toBeInTheDocument();
  });
});
