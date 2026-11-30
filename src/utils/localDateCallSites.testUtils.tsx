import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { PlantDetailHeader } from "../components/PlantDetailHeader/PlantDetailHeader";
import { PaybackCard } from "../pages/home/member/PaybackCard";
import { plantTableColumns, toRecordListItem } from "../pages/production/plantRows";
import { buildMembershipPayback, buildPlant, buildPlantCapabilities } from "../test/fixtures";

/**
 * The screens that show a local date (`format: date`), each rendering
 * "2026-03-01", for the specs proving that it shows the day it names wherever
 * the device is (#461).
 */

export const LOCAL_DATE = "2026-03-01";

const plant = buildPlant({ connectionDate: LOCAL_DATE, capabilities: buildPlantCapabilities({ canRead: true }) });

/** The plant detail header's connection date, once its details are expanded. */
export async function plantDetailHeaderText(): Promise<string> {
  render(
    <MemoryRouter>
      <PlantDetailHeader plant={plant} />
    </MemoryRouter>,
  );
  await userEvent.setup().click(screen.getByRole("button", { name: /^Ver \d+ dato/ }));
  return document.body.textContent ?? "";
}

/** The plant row's connection date, in the narrow layout's line and the wide layout's column. */
export function plantRowTexts(): string[] {
  const column = plantTableColumns.find((candidate) => candidate.key === "connection");
  const { container } = render(<>{column?.render(plant)}</>);
  const line = toRecordListItem(plant).lines?.find((candidate) => typeof candidate === "string" && candidate.startsWith("Conectada"));
  return [String(line), container.textContent ?? ""];
}

/** The payback card's sentence naming the day the community started sharing energy. */
export function paybackCardText(): string {
  const { container } = render(
    <PaybackCard
      payback={buildMembershipPayback({ investmentEur: 1000, savedEur: 250, remainingEur: 750, progressRatio: 0.25, startDate: LOCAL_DATE })}
    />,
  );
  return container.textContent ?? "";
}
