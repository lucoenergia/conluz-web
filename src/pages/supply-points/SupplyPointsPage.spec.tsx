import "@testing-library/jest-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "../../test/renderWithProviders";
import { query } from "../../test/queryState";
import {
  buildCommunity,
  buildCommunityCapabilities,
  buildSupply,
  buildSupplyCapabilities,
  buildUser,
} from "../../test/fixtures";
import type { CommunityCapabilitiesResponse, SupplyCapabilitiesResponse } from "../../api/models";

// Only the reads are replaced. The actions layer runs for real -- which is the
// point: what is under test is that a row's menu and the page's buttons follow
// the capabilities on the payload, and stubbing the action hooks would mean
// restating that rule in the test instead of exercising it. Mutation hooks are
// inert until called, so leaving them real reaches no network.
vi.mock(import("../../api/supplies/supplies"), async (importOriginal) => ({
  ...(await importOriginal()),
  useGetAllSupplies: vi.fn(),
}));
vi.mock(import("../../api/users/users"), async (importOriginal) => ({
  ...(await importOriginal()),
  useGetSuppliesByUserId: vi.fn(),
  useGetUserById: vi.fn(),
}));
vi.mock(import("../../api/communities/communities"), async (importOriginal) => ({
  ...(await importOriginal()),
  useGetCommunityById: vi.fn(),
}));

import { getAllSupplies, useGetAllSupplies } from "../../api/supplies/supplies";
import { getSuppliesByUserId, getUserById, useGetSuppliesByUserId, useGetUserById } from "../../api/users/users";
import { getCommunityById, useGetCommunityById } from "../../api/communities/communities";
import { SupplyPointsPage } from "./SupplyPointsPage";

const COMMUNITY_ID = "community-a";
const NEW_BUTTON = "Nuevo Punto de Suministro";
const IMPORT_BUTTON = /Importar CSV/i;
const MENU_BUTTON = "Más acciones para Casa";
/** Any row's menu button, whichever supply it names. */
const ANY_MENU_BUTTON = /^Más acciones para /;

const supply = (capabilities: Partial<SupplyCapabilitiesResponse>) =>
  buildSupply({
    id: "supply-1",
    code: "ES0021000000000000AA",
    name: "Casa",
    community: { id: COMMUNITY_ID, name: "Sol Común" },
    capabilities: buildSupplyCapabilities({ canRead: true, ...capabilities }),
  });

function setup(options: {
  community?: Partial<CommunityCapabilitiesResponse>;
  supplies?: ReturnType<typeof supply>[];
}) {
  const { community = {}, supplies = [supply({})] } = options;

  vi.mocked(useGetCommunityById).mockReturnValue(
    query.success<typeof getCommunityById>(
      buildCommunity({
        id: COMMUNITY_ID,
        capabilities: buildCommunityCapabilities({ canRead: true, canListSupplies: true, ...community }),
      }),
    ),
  );
  vi.mocked(useGetAllSupplies).mockReturnValue(
    query.success<typeof getAllSupplies>({
      items: supplies,
      size: 10000,
      totalElements: supplies.length,
      totalPages: 1,
      number: 0,
    }),
  );

  return renderWithProviders(<SupplyPointsPage />, { activeCommunityId: COMMUNITY_ID });
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(useGetSuppliesByUserId).mockReturnValue(query.disabled<Awaited<ReturnType<typeof getSuppliesByUserId>>>());
  vi.mocked(useGetUserById).mockReturnValue(query.disabled<Awaited<ReturnType<typeof getUserById>>>());
});

describe("SupplyPointsPage", () => {
  it("UI-LAY-003 names the list Puntos de suministro, as the menu does, in its breadcrumb and its title", () => {
    setup({ community: { canManage: false } });

    const trail = screen.getByRole("navigation", { name: "breadcrumbs" });
    expect(within(trail).getAllByRole("listitem").map((step) => step.textContent)).toEqual(["Inicio", "Puntos de suministro"]);
    expect(screen.getByRole("heading", { level: 1, name: "Puntos de suministro" })).toBeInTheDocument();
  });

  describe("a member of the community", () => {
    it("is offered neither creating nor importing", () => {
      setup({ community: { canManage: false } });

      expect(screen.queryByRole("button", { name: NEW_BUTTON })).not.toBeInTheDocument();
      expect(screen.queryByRole("button", { name: IMPORT_BUTTON })).not.toBeInTheDocument();
    });

    // Their own supply: readable, not editable.
    it("gets a row with no actions menu for a supply they own but may not edit", () => {
      setup({ community: { canManage: false }, supplies: [supply({ canEdit: false })] });

      expect(screen.getByRole("link", { name: "Casa" })).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: MENU_BUTTON })).not.toBeInTheDocument();
    });

    it("gets an empty state that does not tell them to add one", () => {
      setup({ community: { canManage: false }, supplies: [] });

      expect(screen.queryByRole("button", { name: /Crear Punto de Suministro/i })).not.toBeInTheDocument();
      expect(screen.queryByText(/Comienza agregando/i)).not.toBeInTheDocument();
      expect(screen.getByText(/Todavía no hay ningún punto de suministro/i)).toBeInTheDocument();
    });
  });

  describe("an admin of the community", () => {
    it("is offered creating and importing", () => {
      setup({ community: { canManage: true } });

      expect(screen.getByRole("button", { name: NEW_BUTTON })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: IMPORT_BUTTON })).toBeInTheDocument();
    });

    it("gets a row with the actions menu", async () => {
      setup({ community: { canManage: true }, supplies: [supply({ canEdit: true })] });

      await userEvent.click(screen.getByRole("button", { name: MENU_BUTTON }));

      expect(screen.getByText("Editar")).toBeInTheDocument();
      expect(screen.getByText("Deshabilitar")).toBeInTheDocument();
    });

    it("gets an empty state that offers to create the first one", () => {
      setup({ community: { canManage: true }, supplies: [] });

      expect(screen.getByRole("button", { name: /Crear Punto de Suministro/i })).toBeInTheDocument();
    });
  });

  // Every supply carries its own answer, so a list may legitimately mix them.
  it("decides each row from its own supply, not from the community", async () => {
    setup({
      community: { canManage: true },
      supplies: [
        supply({ canEdit: false }),
        { ...supply({ canEdit: true }), id: "supply-2", name: "Garaje" },
      ],
    });

    const menus = screen.getAllByRole("button", { name: ANY_MENU_BUTTON });
    expect(menus).toHaveLength(1);
    expect(menus[0]).toHaveAccessibleName("Más acciones para Garaje");

    // The one menu belongs to the editable supply, not merely to some supply.
    await userEvent.click(menus[0]);
    expect(screen.getByRole("menuitem", { name: "Ver" })).toHaveAttribute(
      "href",
      "/supply-points/supply-2",
    );
  });

  it("#310 AC3 UI-SUP-010 names each row's menu button after its own supply, by its address when it has no name", () => {
    setup({
      community: { canManage: true },
      supplies: [
        supply({ canEdit: true }),
        { ...supply({ canEdit: true }), id: "supply-2", name: "Garaje", code: "ES0021000000000000BB" },
        { ...supply({ canEdit: true }), id: "supply-3", name: null, code: "ES0021000000000000CC", address: "Calle Mayor 3" },
      ],
    });

    const names = screen.getAllByRole("button", { name: ANY_MENU_BUTTON }).map((button) => button.getAttribute("aria-label"));
    // In the list's order (UI-LST-006): by the label each row shows.
    expect(names).toEqual([
      "Más acciones para Calle Mayor 3",
      "Más acciones para Casa",
      "Más acciones para Garaje",
    ]);
    expect(new Set(names).size).toBe(names.length);
  });

  it("UI-SUP-010 shows a supply without a name by its address, and the search finds it by that address", async () => {
    setup({
      supplies: [
        supply({}),
        { ...supply({}), id: "supply-2", name: null, code: "ES0021000000000000BB", address: "Plaza del Pueblo 3" },
      ],
    });

    expect(screen.getByRole("link", { name: "Casa" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Plaza del Pueblo 3" })).toBeInTheDocument();

    await userEvent.type(screen.getByRole("searchbox", { name: "Buscar punto de suministro..." }), "plaza");

    expect(screen.queryByRole("link", { name: "Casa" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Plaza del Pueblo 3" })).toBeInTheDocument();
  });

  // The capabilities have not arrived yet, which is not the same as "no".
  it("offers nothing while the community has not loaded", () => {
    vi.mocked(useGetCommunityById).mockReturnValue(query.loading());
    vi.mocked(useGetAllSupplies).mockReturnValue(
      query.success<typeof getAllSupplies>({
        items: [supply({ canEdit: true })],
        size: 10000,
        totalElements: 1,
        totalPages: 1,
        number: 0,
      }),
    );

    renderWithProviders(<SupplyPointsPage />, { activeCommunityId: COMMUNITY_ID });

    expect(screen.queryByRole("button", { name: NEW_BUTTON })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: IMPORT_BUTTON })).not.toBeInTheDocument();
  });

  /**
   * The ?personId= branch, reached from Members. GET /users/{userId}/supplies
   * is scoped to what the caller may READ (conluz#326), which is plural across
   * the communities they administer -- so the active community still has to be
   * applied here.
   */
  describe("UI-SUP-001 Eliminar punto de suministro on the row menu", () => {
    const DELETE_ITEM = "Eliminar punto de suministro";

    it("UI-SUP-001 is offered for a supply that reports canDelete", async () => {
      setup({ supplies: [supply({ canEdit: true, canDelete: true })] });

      await userEvent.click(screen.getByRole("button", { name: MENU_BUTTON }));

      expect(screen.getByRole("menuitem", { name: DELETE_ITEM })).toBeInTheDocument();
    });

    it("UI-SUP-001 is not offered without canDelete, even with canEdit", async () => {
      setup({ supplies: [supply({ canEdit: true, canDelete: false })] });

      await userEvent.click(screen.getByRole("button", { name: MENU_BUTTON }));

      expect(screen.getByRole("menuitem", { name: "Deshabilitar" })).toBeInTheDocument();
      expect(screen.queryByRole("menuitem", { name: DELETE_ITEM })).not.toBeInTheDocument();
    });

    it("UI-SUP-001 is not offered by a backend that does not report canDelete", async () => {
      const legacy = supply({ canEdit: true });
      delete (legacy.capabilities as Partial<SupplyCapabilitiesResponse>).canDelete;
      setup({ supplies: [legacy] });

      await userEvent.click(screen.getByRole("button", { name: MENU_BUTTON }));

      expect(screen.getByRole("menuitem", { name: "Deshabilitar" })).toBeInTheDocument();
      expect(screen.queryByRole("menuitem", { name: DELETE_ITEM })).not.toBeInTheDocument();
    });

    // The menu now mounts for either answer, so each item must carry its own.
    it("UI-SUP-001 offers a caller who may only delete nothing that needs canEdit", async () => {
      setup({ supplies: [supply({ canDelete: true })] });

      await userEvent.click(screen.getByRole("button", { name: MENU_BUTTON }));

      expect(screen.getByRole("menuitem", { name: DELETE_ITEM })).toBeInTheDocument();
      expect(screen.queryByRole("menuitem", { name: "Editar" })).not.toBeInTheDocument();
      expect(screen.queryByRole("menuitem", { name: "Deshabilitar" })).not.toBeInTheDocument();
    });
  });

  describe("one member's supplies, reached from the members screen", () => {
    const OTHER_COMMUNITY_ID = "community-b";
    const PERSON_ID = "person-1";

    const inCommunity = (id: string, communityId: string, name: string) =>
      buildSupply({
        id,
        code: `ES00210000000000${id.slice(-2)}`,
        name,
        community: { id: communityId, name: communityId },
        capabilities: buildSupplyCapabilities({ canRead: true }),
      });

    function setupPerson(supplies: ReturnType<typeof inCommunity>[], activeCommunityId: string | null = COMMUNITY_ID) {
      vi.mocked(useGetCommunityById).mockReturnValue(
        query.success<typeof getCommunityById>(
          buildCommunity({
            id: COMMUNITY_ID,
            capabilities: buildCommunityCapabilities({ canRead: true, canListSupplies: true }),
          }),
        ),
      );
      vi.mocked(useGetAllSupplies).mockReturnValue(query.disabled<Awaited<ReturnType<typeof getAllSupplies>>>());
      vi.mocked(useGetSuppliesByUserId).mockReturnValue(
        query.success<typeof getSuppliesByUserId>(supplies),
      );
      vi.mocked(useGetUserById).mockReturnValue(
        query.success<typeof getUserById>(buildUser({ id: PERSON_ID, fullName: "Pedro Sánchez" })),
      );

      return renderWithProviders(<SupplyPointsPage />, {
        activeCommunityId,
        route: `/supply-points?personId=${PERSON_ID}`,
      });
    }

    it("lists only the supplies belonging to the community on screen", () => {
      setupPerson([
        inCommunity("supply-a1", COMMUNITY_ID, "Casa en Sol Común"),
        inCommunity("supply-b1", OTHER_COMMUNITY_ID, "Casa en otra comunidad"),
      ]);

      expect(screen.getByRole("link", { name: "Casa en Sol Común" })).toBeInTheDocument();
      // The caller may read this one -- it is theirs to administer elsewhere --
      // but it does not belong under this community's heading.
      expect(screen.queryByRole("link", { name: "Casa en otra comunidad" })).not.toBeInTheDocument();
    });

    it.each([
      ["reports canDelete", true],
      ["does not report canDelete", false],
    ])("UI-SUP-001 offers Eliminar punto de suministro on a member's supply only when it %s", async (_, canDelete) => {
      setupPerson([
        {
          ...inCommunity("supply-a1", COMMUNITY_ID, "Casa en Sol Común"),
          capabilities: buildSupplyCapabilities({ canRead: true, canEdit: true, canDelete }),
        },
      ]);

      await userEvent.click(screen.getByRole("button", { name: "Más acciones para Casa en Sol Común" }));

      expect(!!screen.queryByRole("menuitem", { name: "Eliminar punto de suministro" })).toBe(canDelete);
    });

    it("asks for nothing until the active community is known", () => {
      setupPerson([], null);

      expect(vi.mocked(useGetSuppliesByUserId).mock.calls.at(-1)?.[1]).toMatchObject({
        query: { enabled: false },
      });
    });
  });

});
