import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom";
import { SupplyDetailHeader } from "./SupplyDetailHeader";
import { buildSupply, buildMemberRecord } from "../../test/fixtures";

describe("SupplyDetailHeader", () => {
  const mockSupplyPoint = buildSupply({
    id: "1",
    name: "Test Supply Point",
    code: "ES0031300296192001MB0F",
    address: "Calle Test 123",
    addressRef: "REF123456",
    enabled: true,
    contract: {
      validDateFrom: "2020-01-01",
    },
    distributor: {
      name: "Test Distributor",
      code: "D001",
      pointType: 5,
    },
    shelly: {
      macAddress: "AA:BB:CC:DD:EE:FF",
      id: "shelly-1",
      mqttPrefix: "shellies/test",
    },
    user: { id: "user1" },
    ownerRecord: buildMemberRecord({
      fullName: "John Doe",
      memberNumber: 1,
      contactEmail: "john.doe@example.com",
      address: "Calle Test 1",
      phoneNumber: "600000000",
    }),
  });

  it("UI-SUP-036 offers the status actions it is given, between the transfer and the deletion, and names the opener", async () => {
    const onStatusRequest = vi.fn();
    render(
      <SupplyDetailHeader
        supplyPoint={{ ...mockSupplyPoint, enabled: false, statusEffectiveDate: "2026-07-15" }}
        onTransferRequest={vi.fn()}
        statusActions={["enable", "correct"]}
        onStatusRequest={onStatusRequest}
        onDeleteRequest={vi.fn()}
      />,
    );
    const menuButton = screen.getByRole("button", { name: "Más opciones del punto de suministro" });

    await userEvent.click(menuButton);

    expect(screen.getAllByRole("menuitem").map((item) => item.textContent)).toEqual([
      "Cambiar titular",
      "Reactivar",
      "Corregir fecha de baja",
      "Eliminar punto de suministro",
    ]);
    await userEvent.click(screen.getByRole("menuitem", { name: "Corregir fecha de baja" }));
    expect(onStatusRequest).toHaveBeenCalledExactlyOnceWith("correct", menuButton);
  });

  it("UI-SUP-036 names the correction after the date it corrects", async () => {
    render(
      <SupplyDetailHeader
        supplyPoint={{ ...mockSupplyPoint, enabled: true, statusEffectiveDate: "2026-07-15" }}
        statusActions={["disable", "correct"]}
        onStatusRequest={vi.fn()}
      />,
    );

    await userEvent.click(screen.getByRole("button", { name: "Más opciones del punto de suministro" }));

    expect(screen.getAllByRole("menuitem").map((item) => item.textContent)).toEqual([
      "Dar de baja",
      "Corregir fecha de reactivación",
    ]);
  });

  it("renders supply point information", () => {
    render(<SupplyDetailHeader supplyPoint={mockSupplyPoint} />);

    expect(screen.getByText("Test Supply Point")).toBeInTheDocument();
    expect(screen.getByText("Calle Test 123")).toBeInTheDocument();
  });

  it("UI-SUP-013 shows no status for an enabled supply", () => {
    render(<SupplyDetailHeader supplyPoint={{ ...mockSupplyPoint, enabled: true, statusEffectiveDate: "2026-07-15" }} />);

    expect(screen.queryByText(/de baja/i)).not.toBeInTheDocument();
    expect(screen.queryByText("Activo")).not.toBeInTheDocument();
  });

  it("promotes the CUPS into the strip and offers to copy it", () => {
    render(<SupplyDetailHeader supplyPoint={mockSupplyPoint} />);

    expect(screen.getByText("CUPS")).toBeInTheDocument();
    expect(screen.getByText("ES0031300296192001MB0F")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Copiar CUPS" })).toBeInTheDocument();
  });

  it("keeps the cadastral reference and the owner behind the details toggle", async () => {
    const user = userEvent.setup();
    render(<SupplyDetailHeader supplyPoint={mockSupplyPoint} />);

    expect(screen.queryByText("Referencia catastral")).not.toBeInTheDocument();
    expect(screen.queryByText("John Doe")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Ver 2 datos más" }));

    expect(screen.getByText("Referencia catastral")).toBeInTheDocument();
    expect(screen.getByText("REF123456")).toBeInTheDocument();
    expect(screen.getByText("Propietario")).toBeInTheDocument();
    expect(screen.getByText("John Doe")).toBeInTheDocument();
  });

  it("UI-SUP-005 shows no owner when the owner has no record in the supply's community", async () => {
    const user = userEvent.setup();
    render(<SupplyDetailHeader supplyPoint={{ ...mockSupplyPoint, ownerRecord: null }} />);

    await user.click(screen.getByRole("button", { name: "Ver 2 datos más" }));

    expect(screen.getByText("Propietario").parentElement).toHaveTextContent("-");
    expect(screen.queryByText("John Doe")).not.toBeInTheDocument();
  });

  it("UI-SUP-005 shows, for one owner, the record of each supply's own community", async () => {
    const user = userEvent.setup();
    const inSur = {
      ...mockSupplyPoint,
      id: "supply-sur",
      community: { id: "c-sur", name: "Comunidad Sur" },
      ownerRecord: buildMemberRecord({ fullName: "John A. Doe" }),
    };
    const { rerender } = render(<SupplyDetailHeader supplyPoint={mockSupplyPoint} />);
    await user.click(screen.getByRole("button", { name: "Ver 2 datos más" }));
    expect(screen.getByText("John Doe")).toBeInTheDocument();

    rerender(<SupplyDetailHeader supplyPoint={inSur} />);

    expect(screen.getByText("John A. Doe")).toBeInTheDocument();
    expect(screen.queryByText("John Doe")).not.toBeInTheDocument();
  });

  it("UI-SUP-010 falls back to the address as the title when the supply has no name", () => {
    render(<SupplyDetailHeader supplyPoint={{ ...mockSupplyPoint, name: null }} />);

    expect(screen.getByRole("heading", { level: 1, name: "Calle Test 123" })).toBeInTheDocument();
  });

  it("UI-SUP-013 says since when a disabled supply is out of its community, in a neutral chip", () => {
    render(<SupplyDetailHeader supplyPoint={{ ...mockSupplyPoint, enabled: false, statusEffectiveDate: "2026-07-15" }} />);

    const chip = screen.getByText("De baja desde el 15/07/2026").closest(".MuiChip-root");
    expect(chip).toHaveClass("MuiChip-colorDefault");
    expect(screen.queryByText("Inactivo")).not.toBeInTheDocument();
  });

  it("UI-SUP-013 says \"Dado de baja\" for a disabled supply with no recorded date", () => {
    render(<SupplyDetailHeader supplyPoint={{ ...mockSupplyPoint, enabled: false, statusEffectiveDate: null }} />);

    expect(screen.getByText("Dado de baja").closest(".MuiChip-root")).toHaveClass("MuiChip-colorDefault");
  });

  it("renders default texts when supply point data is missing", () => {
    render(<SupplyDetailHeader />);

    expect(screen.getByText("Punto de Suministro")).toBeInTheDocument();
    expect(screen.getByText("Dirección no disponible")).toBeInTheDocument();
  });

  it("names each missing field rather than counting anonymous dashes", async () => {
    const user = userEvent.setup();
    render(<SupplyDetailHeader />);

    // The CUPS has no value, so it has no copy button either.
    expect(screen.getByText("CUPS").parentElement).toHaveTextContent("-");
    expect(screen.queryByRole("button", { name: "Copiar CUPS" })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Ver 2 datos más" }));

    expect(screen.getByText("Referencia catastral").parentElement).toHaveTextContent("-");
    expect(screen.getByText("Propietario").parentElement).toHaveTextContent("-");
  });

  it("renders neither the strip nor the details toggle when loading", () => {
    render(<SupplyDetailHeader supplyPoint={mockSupplyPoint} isLoading={true} />);

    expect(screen.queryByText("CUPS")).not.toBeInTheDocument();
    expect(screen.queryByText("Referencia catastral")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Ver \d+ dato/ })).not.toBeInTheDocument();
  });

  it("renders neither the strip nor the details toggle on error", () => {
    render(<SupplyDetailHeader supplyPoint={mockSupplyPoint} error={new Error("Test error")} />);

    expect(screen.queryByText("CUPS")).not.toBeInTheDocument();
    expect(screen.queryByText("Referencia catastral")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Ver \d+ dato/ })).not.toBeInTheDocument();
  });

  it("does not render status chip when loading", () => {
    render(<SupplyDetailHeader supplyPoint={{ ...mockSupplyPoint, enabled: false }} isLoading={true} />);

    expect(screen.queryByText(/de baja/i)).not.toBeInTheDocument();
  });
});
