import { describe, it, expect, vi, beforeEach, type Mock } from "vitest";
import {
  getGetAllSuppliesQueryKey,
  getGetSupplyDailyConsumptionQueryKey,
  getGetSupplyDatadisConsumptionHourlyMonthsQueryKey,
  getGetSupplyEnergyMetricsQueryKey,
  getGetSupplyEnergyTodayQueryKey,
  getGetSupplyHourlyConsumptionQueryKey,
  getGetSupplyMonthlyConsumptionQueryKey,
  getGetSupplyQueryKey,
  getGetSupplyYearlyConsumptionQueryKey,
  useCorrectSupplyStatusDate,
  useDeleteSupply,
  useDisableSupply,
  useEnableSupply,
  useImportSupplyHourlyCurve,
  useTransferSupplyOwnership,
  useUpdateSupply,
} from "../../api/supplies/supplies";
import { getGetAllPlantsQueryKey, useCreatePlant } from "../../api/plants/plants";
import { getGetSuppliesByUserIdQueryKey } from "../../api/users/users";
import {
  getGetAllCommunitiesQueryKey,
  getGetCommunityByIdQueryKey,
  getGetCommunityDailyEnergySeriesQueryKey,
  getGetCommunityEnergyMetricsQueryKey,
  getGetCommunityHourlyEnergySeriesQueryKey,
  getGetCommunityMonthlyEnergySeriesQueryKey,
} from "../../api/communities/communities";
import {
  getGetMembershipDailyConsumptionQueryKey,
  getGetMembershipEnergyMetricsQueryKey,
  getGetMembershipHourlyConsumptionQueryKey,
  getGetMembershipHourlyProfileQueryKey,
  getGetMembershipMonthlyConsumptionQueryKey,
  getGetMembershipPaybackQueryKey,
} from "../../api/memberships/memberships";
import { apiError } from "../../test/apiError";
import { buildMembership, buildSupply, buildSupplyCapabilities } from "../../test/fixtures";
import { mutation } from "../../test/queryState";
import { renderHookWithProviders } from "../../test/renderWithProviders";
import { useSupplyActions } from "./useSupplyActions";
import { downloadSupplyHourlyCurveFile } from "../../pages/supply-points/downloadSupplyHourlyCurveFile";
import { triggerBrowserDownload } from "../../utils/triggerBrowserDownload";
import { UpdatePlantBodyInverterProvider } from "../../api/models";

/** Complete bodies: a partial would hide a field the screen must supply. */
const UPDATE_SUPPLY_BODY = {
  code: "TEST-SUPPLY-CODE",
  name: "TEST-SUPPLY-NAME",
  address: "TEST-ADDRESS",
  addressRef: "TEST-ADDRESS-REF",
};
const CREATE_PLANT_BODY = {
  providerCode: "TEST-PROVIDER-CODE",
  name: "TEST-PLANT-NAME",
  supplyCode: "TEST-SUPPLY-CODE",
  inverterProvider: UpdatePlantBodyInverterProvider.HUAWEI,
  address: "TEST-ADDRESS",
  peakPowerKWp: 90001,
  nominalPowerKW: 90003,
};

vi.mock(import("../../api/supplies/supplies"), async (importOriginal) => ({
  ...(await importOriginal()),
  useUpdateSupply: vi.fn(),
  useEnableSupply: vi.fn(),
  useDisableSupply: vi.fn(),
  useCorrectSupplyStatusDate: vi.fn(),
  useDeleteSupply: vi.fn(),
  useTransferSupplyOwnership: vi.fn(),
  useImportSupplyHourlyCurve: vi.fn(),
}));
vi.mock(import("../../pages/supply-points/downloadSupplyHourlyCurveFile"), () => ({ downloadSupplyHourlyCurveFile: vi.fn() }));
vi.mock(import("../../utils/triggerBrowserDownload"), () => ({ triggerBrowserDownload: vi.fn() }));
vi.mock(import("../../api/plants/plants"), async (importOriginal) => ({
  ...(await importOriginal()),
  useCreatePlant: vi.fn(),
}));

const COMMUNITY_ID = "TEST-COMMUNITY-ID";
const SUPPLY_ID = "TEST-SUPPLY-ID";

const OWNER_ID = "TEST-OWNER-ID";

const supplyWith = (capabilities: Parameters<typeof buildSupplyCapabilities>[0]) =>
  buildSupply({
    id: SUPPLY_ID,
    user: { id: OWNER_ID },
    capabilities: buildSupplyCapabilities(capabilities),
  });

const render = (supply: ReturnType<typeof buildSupply> | undefined) =>
  renderHookWithProviders(() => useSupplyActions().forSupply(supply), {
    activeCommunityId: COMMUNITY_ID,
  });

let mutateAsync: Mock;

beforeEach(() => {
  mutateAsync = vi.fn().mockResolvedValue(undefined);
  vi.mocked(useUpdateSupply).mockReturnValue(mutation.idle({ mutateAsync }));
  vi.mocked(useEnableSupply).mockReturnValue(mutation.idle({ mutateAsync }));
  vi.mocked(useDisableSupply).mockReturnValue(mutation.idle({ mutateAsync }));
  vi.mocked(useCorrectSupplyStatusDate).mockReturnValue(mutation.idle({ mutateAsync }));
  vi.mocked(useDeleteSupply).mockReturnValue(mutation.idle({ mutateAsync }));
  vi.mocked(useCreatePlant).mockReturnValue(mutation.idle({ mutateAsync }));
  vi.mocked(useTransferSupplyOwnership).mockReturnValue(mutation.idle({ mutateAsync }));
  vi.mocked(useImportSupplyHourlyCurve).mockReturnValue(mutation.idle({ mutateAsync }));
});

describe("useSupplyActions", () => {
  it("withholds every action when the supply permits none", () => {
    const { result } = render(supplyWith({}));

    expect(result.current.actions.edit).toBeUndefined();
    expect(result.current.actions.enable).toBeUndefined();
    expect(result.current.actions.disable).toBeUndefined();
    expect(result.current.actions.createPlant).toBeUndefined();
    expect(result.current.actions.remove).toBeUndefined();
    expect(result.current.actions.transferOwnership).toBeUndefined();
    expect(result.current.outcomes.edit).toEqual({ state: "denied" });
    expect(result.current.outcomes.remove).toEqual({ state: "denied" });
    expect(result.current.outcomes.transferOwnership).toEqual({ state: "denied" });
  });

  it("withholds every action and reports pending while the supply has not arrived", () => {
    const { result } = render(undefined);

    expect(result.current.actions.edit).toBeUndefined();
    expect(result.current.outcomes.edit).toEqual({ state: "pending" });
    expect(mutateAsync).not.toHaveBeenCalled();
  });

  // canEdit is one flag for edit and the status actions, by the backend's own
  // doc. A screen cannot offer edit without a status change, and this records
  // that rather than inventing a distinction the API does not make.
  it("hands back edit and the status change that applies together, because canEdit answers for all", () => {
    const { result } = render(supplyWith({ canEdit: true }));

    expect(result.current.actions.edit).toBeDefined();
    expect(result.current.actions.disable).toBeDefined();
    // A different flag, so it must not come along.
    expect(result.current.actions.createPlant).toBeUndefined();
  });

  describe("UI-SUP-036 status actions, each only where it applies", () => {
    const enabledWith = (overrides: Parameters<typeof buildSupply>[0]) =>
      buildSupply({ id: SUPPLY_ID, user: { id: OWNER_ID }, capabilities: buildSupplyCapabilities({ canEdit: true }), ...overrides });

    it("UI-SUP-036 gives an enabled supply 'Dar de baja' and never 'Reactivar'", () => {
      const { result } = render(enabledWith({ enabled: true }));

      expect(result.current.actions.disable).toBeDefined();
      expect(result.current.actions.enable).toBeUndefined();
      expect(result.current.outcomes.enable).toEqual({ state: "denied" });
    });

    it("UI-SUP-036 gives a disabled supply 'Reactivar' and never 'Dar de baja'", () => {
      const { result } = render(enabledWith({ enabled: false }));

      expect(result.current.actions.enable).toBeDefined();
      expect(result.current.actions.disable).toBeUndefined();
    });

    it("UI-SUP-036 never gives 'Dar de baja' for a plant's own supply, which the backend always refuses", () => {
      const { result } = render(
        enabledWith({ enabled: true, plant: { id: "TEST-PLANT-ID", name: "TEST-PLANT-NAME" } }),
      );

      expect(result.current.actions.disable).toBeUndefined();
      expect(result.current.outcomes.disable).toEqual({ state: "denied" });
      // The other actions canEdit answers for are unaffected.
      expect(result.current.actions.edit).toBeDefined();
    });

    it("UI-SUP-036 gives the correction only to a supply with a recorded status change", () => {
      expect(render(enabledWith({ statusEffectiveDate: null })).result.current.actions.correctStatusDate).toBeUndefined();
      expect(
        render(enabledWith({ statusEffectiveDate: "2026-07-15" })).result.current.actions.correctStatusDate,
      ).toBeDefined();
      expect(
        render(enabledWith({ enabled: false, statusEffectiveDate: "2026-07-15" })).result.current.actions
          .correctStatusDate,
      ).toBeDefined();
    });

    it("UI-SUP-036 gives no status action without canEdit, whatever the supply's state", () => {
      const { result } = render(
        buildSupply({ id: SUPPLY_ID, enabled: false, statusEffectiveDate: "2026-07-15", capabilities: buildSupplyCapabilities({}) }),
      );

      expect(result.current.actions.enable).toBeUndefined();
      expect(result.current.actions.correctStatusDate).toBeUndefined();
      expect(result.current.outcomes.enable).toEqual({ state: "denied" });
    });

    it("UI-SUP-036 reports pending, not denied, while the supply has not arrived", () => {
      const { result } = render(undefined);

      expect(result.current.outcomes.disable).toEqual({ state: "pending" });
      expect(result.current.outcomes.correctStatusDate).toEqual({ state: "pending" });
    });

    it("UI-SUP-038 sends the effective date the screen supplies, to the endpoint of each action", async () => {
      const disableAsync = vi.fn().mockResolvedValue(buildSupply({ enabled: false }));
      const enableAsync = vi.fn().mockResolvedValue(buildSupply({ enabled: true }));
      const correctAsync = vi.fn().mockResolvedValue(buildSupply({ enabled: false }));
      vi.mocked(useDisableSupply).mockReturnValue(mutation.idle({ mutateAsync: disableAsync }));
      vi.mocked(useEnableSupply).mockReturnValue(mutation.idle({ mutateAsync: enableAsync }));
      vi.mocked(useCorrectSupplyStatusDate).mockReturnValue(mutation.idle({ mutateAsync: correctAsync }));

      await render(enabledWith({ enabled: true })).result.current.actions.disable?.run("2026-07-01");
      await render(enabledWith({ enabled: false })).result.current.actions.enable?.run("2026-08-01");
      await render(enabledWith({ enabled: false, statusEffectiveDate: "2026-07-01" })).result.current.actions.correctStatusDate?.run(
        "2026-06-30",
      );

      expect(disableAsync).toHaveBeenCalledExactlyOnceWith({ supplyId: SUPPLY_ID, data: { effectiveDate: "2026-07-01" } });
      expect(enableAsync).toHaveBeenCalledExactlyOnceWith({ supplyId: SUPPLY_ID, data: { effectiveDate: "2026-08-01" } });
      expect(correctAsync).toHaveBeenCalledExactlyOnceWith({ supplyId: SUPPLY_ID, data: { effectiveDate: "2026-06-30" } });
    });

    it("UI-SUP-038 hands back the supply as it now stands", async () => {
      const changed = buildSupply({ id: SUPPLY_ID, enabled: false, statusEffectiveDate: "2026-07-01" });
      mutateAsync.mockResolvedValue(changed);

      await expect(render(enabledWith({ enabled: true })).result.current.actions.disable?.run("2026-07-01")).resolves.toEqual({
        ok: true,
        supply: changed,
      });
    });

    it.each([
      ["disable", { enabled: true }],
      ["enable", { enabled: false }],
      ["correctStatusDate", { enabled: false, statusEffectiveDate: "2026-07-01" }],
    ] as const)(
      "UI-SUP-038 %s invalidates every read of the supply, its owner's figures, the community's figures and the supply's own",
      async (action, state) => {
        const { result, queryClient } = render(enabledWith(state));
        const invalidateQueries = vi.spyOn(queryClient, "invalidateQueries");

        await result.current.actions[action]?.run("2026-07-01");

        const keys = invalidateQueries.mock.calls.map(([filters]) => filters?.queryKey);
        expect(keys).toEqual(
          expect.arrayContaining([
            // The supply and the listings that show it (?personId= included).
            getGetSupplyQueryKey(SUPPLY_ID),
            getGetAllSuppliesQueryKey(COMMUNITY_ID),
            getGetSuppliesByUserIdQueryKey(OWNER_ID),
            // Every figure of the owner's membership.
            getGetMembershipEnergyMetricsQueryKey(COMMUNITY_ID, OWNER_ID),
            getGetMembershipMonthlyConsumptionQueryKey(COMMUNITY_ID, OWNER_ID),
            getGetMembershipDailyConsumptionQueryKey(COMMUNITY_ID, OWNER_ID),
            getGetMembershipHourlyConsumptionQueryKey(COMMUNITY_ID, OWNER_ID),
            getGetMembershipHourlyProfileQueryKey(COMMUNITY_ID, OWNER_ID),
            getGetMembershipPaybackQueryKey(COMMUNITY_ID, OWNER_ID),
            // The community analysis page.
            getGetCommunityEnergyMetricsQueryKey(COMMUNITY_ID),
            getGetCommunityHourlyEnergySeriesQueryKey(COMMUNITY_ID),
            getGetCommunityDailyEnergySeriesQueryKey(COMMUNITY_ID),
            getGetCommunityMonthlyEnergySeriesQueryKey(COMMUNITY_ID),
            // The supply's own figures.
            getGetSupplyEnergyMetricsQueryKey(SUPPLY_ID),
            getGetSupplyEnergyTodayQueryKey(SUPPLY_ID),
            getGetSupplyHourlyConsumptionQueryKey(SUPPLY_ID),
            getGetSupplyDailyConsumptionQueryKey(SUPPLY_ID),
            getGetSupplyMonthlyConsumptionQueryKey(SUPPLY_ID),
            getGetSupplyYearlyConsumptionQueryKey(SUPPLY_ID),
          ]),
        );
      },
    );

    it("UI-SUP-038 invalidates no user's reads for a supply with no owner", async () => {
      const { result, queryClient } = render(enabledWith({ user: null }));
      const invalidateQueries = vi.spyOn(queryClient, "invalidateQueries");

      await result.current.actions.disable?.run("2026-07-01");

      const keys = invalidateQueries.mock.calls.map(([filters]) => String(filters?.queryKey?.[0]));
      expect(keys.some((key) => key.includes("/users/") || key.includes("/memberships/"))).toBe(false);
    });

    it.each(["SUPPLY_ALREADY_DISABLED", "SUPPLY_ALREADY_ENABLED", "SUPPLY_STATUS_CHANGE_NOT_FOUND"] as const)(
      "UI-SUP-039 refreshes the supply and its lists after %s, which says the screen was stale",
      async (code) => {
        const refusal = apiError(409, { code });
        mutateAsync.mockRejectedValue(refusal);
        const { result, queryClient } = render(enabledWith({ enabled: true }));
        const invalidateQueries = vi.spyOn(queryClient, "invalidateQueries");

        await expect(result.current.actions.disable?.run("2026-07-01")).resolves.toEqual({ error: refusal });

        expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: getGetSupplyQueryKey(SUPPLY_ID) });
        expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: getGetAllSuppliesQueryKey(COMMUNITY_ID) });
        expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: getGetSuppliesByUserIdQueryKey(OWNER_ID) });
      },
    );

    it("UI-SUP-039 leaves the cache alone after any other refusal", async () => {
      mutateAsync.mockRejectedValue(apiError(409, { code: "SUPPLY_STATUS_DATE_BEFORE_PREVIOUS" }));
      const { result, queryClient } = render(enabledWith({ enabled: true }));
      const invalidateQueries = vi.spyOn(queryClient, "invalidateQueries");

      await result.current.actions.disable?.run("2026-07-01");

      expect(invalidateQueries).not.toHaveBeenCalled();
    });
  });

  it("gates createPlant on the supply's own canCreatePlant, not on canEdit", () => {
    const { result } = render(supplyWith({ canCreatePlant: true }));

    expect(result.current.actions.createPlant).toBeDefined();
    expect(result.current.actions.edit).toBeUndefined();
  });

  it("calls the mutation with the supply id and body the screen supplies", async () => {
    const { result } = render(supplyWith({ canEdit: true }));

    await expect(result.current.actions.edit?.run(UPDATE_SUPPLY_BODY)).resolves.toEqual({ ok: true });
    expect(mutateAsync).toHaveBeenCalledWith({ supplyId: SUPPLY_ID, data: UPDATE_SUPPLY_BODY });
  });

  it("refreshes the plant list too when a plant is created from the supply", async () => {
    mutateAsync.mockResolvedValue({ id: "TEST-PLANT-ID" });
    const { result, queryClient } = render(supplyWith({ canCreatePlant: true }));
    const invalidateQueries = vi.spyOn(queryClient, "invalidateQueries");

    await result.current.actions.createPlant?.run(CREATE_PLANT_BODY);

    expect(invalidateQueries).toHaveBeenCalledWith({
      queryKey: getGetAllPlantsQueryKey(COMMUNITY_ID),
    });
  });

  it("hands back the refusal of an edit and leaves the cache alone", async () => {
    const refusal = new Error("boom");
    mutateAsync.mockRejectedValue(refusal);
    const { result, queryClient } = render(supplyWith({ canEdit: true }));
    const invalidateQueries = vi.spyOn(queryClient, "invalidateQueries");

    await expect(result.current.actions.edit?.run(UPDATE_SUPPLY_BODY)).resolves.toEqual({ error: refusal });
    expect(invalidateQueries).not.toHaveBeenCalled();
  });

  it("carries each mutation's own pending flag", () => {
    vi.mocked(useDisableSupply).mockReturnValue(
      mutation.pending({ supplyId: SUPPLY_ID, data: { effectiveDate: "2026-07-01" } }, { mutateAsync }),
    );
    const { result } = render(supplyWith({ canEdit: true }));

    expect(result.current.actions.disable?.isPending).toBe(true);
    expect(result.current.actions.edit?.isPending).toBe(false);
  });

  describe("remove", () => {
    it("UI-SUP-001 is handed back only for the supply's own canDelete", () => {
      expect(render(supplyWith({ canDelete: true })).result.current.actions.remove).toBeDefined();
      // canEdit answers for edit, enable and disable, never for delete.
      expect(render(supplyWith({ canEdit: true })).result.current.actions.remove).toBeUndefined();
    });

    it("UI-SUP-001 is withheld from a backend that does not report canDelete", () => {
      // A backend without lucoenergia/conluz#412 sends no canDelete at all.
      const capabilities = buildSupplyCapabilities({ canEdit: true });
      delete (capabilities as Partial<typeof capabilities>).canDelete;
      const { result } = render(buildSupply({ id: SUPPLY_ID, capabilities }));

      expect(result.current.actions.remove).toBeUndefined();
      expect(result.current.outcomes.remove).toEqual({ state: "denied" });
    });

    it("sends the supply's id, and hands back how the purge of its data went", async () => {
      const purge = { outcome: "PARTIAL", failedSources: ["SHELLY"] } as const;
      mutateAsync.mockResolvedValue({ purge });
      const { result } = render(supplyWith({ canDelete: true }));

      await expect(result.current.actions.remove?.run()).resolves.toEqual({ ok: true, purge });
      expect(mutateAsync).toHaveBeenCalledWith({ supplyId: SUPPLY_ID });
    });

    it("UI-SUP-003 removes the supply and refreshes every read that names or counts it", async () => {
      mutateAsync.mockResolvedValue({ purge: { outcome: "COMPLETE", failedSources: [] } });
      const { result, queryClient } = render(supplyWith({ canDelete: true }));
      const invalidateQueries = vi.spyOn(queryClient, "invalidateQueries");
      const removeQueries = vi.spyOn(queryClient, "removeQueries");

      await result.current.actions.remove?.run();

      // Never refetched: that could only answer 404. Dropped where nobody reads
      // it; only marked stale where the detail page, which is leaving, does.
      expect(removeQueries).toHaveBeenCalledWith({ queryKey: getGetSupplyQueryKey(SUPPLY_ID), type: "inactive" });
      expect(invalidateQueries).toHaveBeenCalledWith({
        queryKey: getGetSupplyQueryKey(SUPPLY_ID),
        refetchType: "none",
      });
      expect(invalidateQueries).not.toHaveBeenCalledWith({ queryKey: getGetSupplyQueryKey(SUPPLY_ID) });
      for (const queryKey of [
        getGetAllSuppliesQueryKey(COMMUNITY_ID),
        getGetSuppliesByUserIdQueryKey(OWNER_ID),
        getGetAllCommunitiesQueryKey(),
        getGetCommunityByIdQueryKey(COMMUNITY_ID),
        getGetMembershipEnergyMetricsQueryKey(COMMUNITY_ID, OWNER_ID),
        getGetMembershipMonthlyConsumptionQueryKey(COMMUNITY_ID, OWNER_ID),
      ]) {
        expect(invalidateQueries).toHaveBeenCalledWith({ queryKey });
      }
    });

    it("UI-SUP-004 hands back a 409 and leaves the cache alone, so the supply stays", async () => {
      const error = apiError(409, { code: "SUPPLY_HAS_PLANTS" });
      mutateAsync.mockRejectedValue(error);
      const { result, queryClient } = render(supplyWith({ canDelete: true }));
      const invalidateQueries = vi.spyOn(queryClient, "invalidateQueries");
      const removeQueries = vi.spyOn(queryClient, "removeQueries");

      await expect(result.current.actions.remove?.run()).resolves.toEqual({ error });
      expect(invalidateQueries).not.toHaveBeenCalled();
      expect(removeQueries).not.toHaveBeenCalled();
    });

    it("UI-SUP-004 hands back a 404 and refreshes the reads, because the supply is already gone", async () => {
      const error = apiError(404);
      mutateAsync.mockRejectedValue(error);
      const { result, queryClient } = render(supplyWith({ canDelete: true }));
      const invalidateQueries = vi.spyOn(queryClient, "invalidateQueries");
      const removeQueries = vi.spyOn(queryClient, "removeQueries");

      await expect(result.current.actions.remove?.run()).resolves.toEqual({ error });
      expect(removeQueries).toHaveBeenCalledWith({ queryKey: getGetSupplyQueryKey(SUPPLY_ID), type: "inactive" });
      expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: getGetAllSuppliesQueryKey(COMMUNITY_ID) });
      expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: getGetSuppliesByUserIdQueryKey(OWNER_ID) });
    });
  });

  describe("transferOwnership", () => {
    const NEW_OWNER = buildMembership({ id: "TEST-NEW-MEMBERSHIP-ID", user: { id: "TEST-NEW-OWNER-ID" }, personalId: "TEST-NEW-PERSONAL-ID" });
    const REQUEST = { newOwner: NEW_OWNER, effectiveDate: "2026-03-01" };

    it("UI-SUP-024 is handed back only for the supply's own canTransferOwnership", () => {
      // canEdit and canDelete are other answers: a community admin holds them
      // too, but they do not stand in for this one.
      expect(render(supplyWith({ canEdit: true, canDelete: true })).result.current.actions.transferOwnership).toBeUndefined();

      const { result } = render(supplyWith({ canTransferOwnership: true }));
      expect(result.current.actions.transferOwnership).toBeDefined();
      expect(result.current.outcomes.transferOwnership).toEqual({ state: "allowed" });
      expect(result.current.actions.edit).toBeUndefined();
    });

    it("sends the new owner's personal ID and the effective date, and hands back the transferred supply", async () => {
      const transferred = buildSupply({ id: SUPPLY_ID, user: { id: NEW_OWNER.user.id } });
      mutateAsync.mockResolvedValue(transferred);
      const { result } = render(supplyWith({ canTransferOwnership: true }));

      await expect(result.current.actions.transferOwnership?.run(REQUEST)).resolves.toEqual({ ok: true, supply: transferred });
      expect(mutateAsync).toHaveBeenCalledWith({
        supplyId: SUPPLY_ID,
        data: { newOwnerPersonalId: "TEST-NEW-PERSONAL-ID", effectiveDate: "2026-03-01" },
      });
    });

    it.each([
      ["previous", OWNER_ID],
      ["new", "TEST-NEW-OWNER-ID"],
    ])("UI-SUP-028 refreshes every read of the %s owner's supplies and figures", async (_, ownerId) => {
      const { result, queryClient } = render(supplyWith({ canTransferOwnership: true }));
      const invalidateQueries = vi.spyOn(queryClient, "invalidateQueries");

      await result.current.actions.transferOwnership?.run(REQUEST);

      for (const queryKey of [
        getGetSuppliesByUserIdQueryKey(ownerId),
        // Prefixes over every period.
        getGetMembershipEnergyMetricsQueryKey(COMMUNITY_ID, ownerId),
        getGetMembershipMonthlyConsumptionQueryKey(COMMUNITY_ID, ownerId),
        getGetMembershipDailyConsumptionQueryKey(COMMUNITY_ID, ownerId),
        getGetMembershipHourlyConsumptionQueryKey(COMMUNITY_ID, ownerId),
        getGetMembershipHourlyProfileQueryKey(COMMUNITY_ID, ownerId),
        getGetMembershipPaybackQueryKey(COMMUNITY_ID, ownerId),
      ]) {
        expect(invalidateQueries).toHaveBeenCalledWith({ queryKey });
      }
    });

    it("UI-SUP-028 refreshes the supply and the community's supply list", async () => {
      const { result, queryClient } = render(supplyWith({ canTransferOwnership: true }));
      const invalidateQueries = vi.spyOn(queryClient, "invalidateQueries");

      await result.current.actions.transferOwnership?.run(REQUEST);

      expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: getGetSupplyQueryKey(SUPPLY_ID) });
      // No params, so the key is a prefix and every page and filter variant matches.
      expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: getGetAllSuppliesQueryKey(COMMUNITY_ID) });
    });

    it("UI-SUP-028 refreshes only the new owner's reads for a supply that had no owner", async () => {
      const { result, queryClient } = render(
        buildSupply({ id: SUPPLY_ID, user: null, capabilities: buildSupplyCapabilities({ canTransferOwnership: true }) }),
      );
      const invalidateQueries = vi.spyOn(queryClient, "invalidateQueries");

      await result.current.actions.transferOwnership?.run(REQUEST);

      expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: getGetSuppliesByUserIdQueryKey("TEST-NEW-OWNER-ID") });
      // The supply, the community's list, and seven reads of the new owner.
      expect(invalidateQueries).toHaveBeenCalledTimes(9);
    });

    it("hands back the refusal and leaves the cache alone", async () => {
      const refusal = apiError(409, { code: "SUPPLY_ALREADY_OWNED_BY_USER" });
      mutateAsync.mockRejectedValue(refusal);
      const { result, queryClient } = render(supplyWith({ canTransferOwnership: true }));
      const invalidateQueries = vi.spyOn(queryClient, "invalidateQueries");

      await expect(result.current.actions.transferOwnership?.run(REQUEST)).resolves.toEqual({ error: refusal });
      expect(invalidateQueries).not.toHaveBeenCalled();
    });
  });

  describe("downloadHourlyCurve", () => {
    const CUPS = "ES0021000000000000AA";
    const withCode = (capabilities: Parameters<typeof buildSupplyCapabilities>[0]) =>
      buildSupply({ id: SUPPLY_ID, code: CUPS, user: { id: OWNER_ID }, capabilities: buildSupplyCapabilities(capabilities) });

    beforeEach(() => {
      vi.mocked(downloadSupplyHourlyCurveFile).mockReset();
      vi.mocked(triggerBrowserDownload).mockReset();
    });

    it("UI-SUP-030 is handed back only for the supply's own canRead", () => {
      expect(render(withCode({ canRead: true })).result.current.actions.downloadHourlyCurve).toBeDefined();
      // canEdit or canDelete without canRead does not open the curve.
      const { result } = render(withCode({ canEdit: true, canDelete: true }));
      expect(result.current.actions.downloadHourlyCurve).toBeUndefined();
      expect(result.current.outcomes.downloadHourlyCurve).toEqual({ state: "denied" });
    });

    it("UI-SUP-030 reports pending, and hands back nothing, while the supply has not arrived", () => {
      const { result } = render(undefined);

      expect(result.current.actions.downloadHourlyCurve).toBeUndefined();
      expect(result.current.outcomes.downloadHourlyCurve).toEqual({ state: "pending" });
    });

    it("UI-SUP-031 asks for the supply's month by id and CUPS, and saves the file it gets back unchanged", async () => {
      const blob = new Blob(["cups;date;time\r\n"], { type: "text/csv" });
      vi.mocked(downloadSupplyHourlyCurveFile).mockResolvedValue({ blob, filename: `${CUPS}-2026-10.csv` });
      const { result } = render(withCode({ canRead: true }));

      await expect(result.current.actions.downloadHourlyCurve!.run("2026-10")).resolves.toEqual({ ok: true });
      expect(downloadSupplyHourlyCurveFile).toHaveBeenCalledWith(SUPPLY_ID, CUPS, "2026-10");
      expect(triggerBrowserDownload).toHaveBeenCalledWith(blob, `${CUPS}-2026-10.csv`);
    });

    it("UI-SUP-032 hands back the refusal with its Blob body parsed, and saves nothing", async () => {
      const refusal = apiError(403, { code: "USER_PASSWORD_CHANGE_REQUIRED" });
      const body = refusal.response.data;
      refusal.response.data = new Blob([JSON.stringify(body)], { type: "application/json" });
      vi.mocked(downloadSupplyHourlyCurveFile).mockRejectedValue(refusal);
      const { result } = render(withCode({ canRead: true }));

      const outcome = await result.current.actions.downloadHourlyCurve!.run("2026-10");

      expect(outcome).toEqual({ error: expect.objectContaining({ response: expect.objectContaining({ data: body }) }) });
      expect(triggerBrowserDownload).not.toHaveBeenCalled();
    });
  });

  describe("importHourlyCurve", () => {
    const FILE = new File(["CUPS;Fecha;Hora;AE_kWh;AS_KWh;AE_AUTOCONS_kWh;REAL/ESTIMADO\r\n"], "curva.csv", { type: "text/csv" });
    const IMPORTED = { startDate: "2026-10-01T00:00:00+02:00", endDate: "2026-11-01T00:00:00+01:00", hours: 745 };

    it("UI-SUP-030 is handed back only for the supply's own canImportHourlyCurve", () => {
      expect(render(supplyWith({ canImportHourlyCurve: true })).result.current.actions.importHourlyCurve).toBeDefined();
      // The owner reads the supply but may not upload; neither may an editor without the flag.
      const { result } = render(supplyWith({ canRead: true, canEdit: true, canTransferOwnership: true }));
      expect(result.current.actions.importHourlyCurve).toBeUndefined();
      expect(result.current.outcomes.importHourlyCurve).toEqual({ state: "denied" });
    });

    it("UI-SUP-030 reports pending, and hands back nothing, while the supply has not arrived", () => {
      const { result } = render(undefined);

      expect(result.current.actions.importHourlyCurve).toBeUndefined();
      expect(result.current.outcomes.importHourlyCurve).toEqual({ state: "pending" });
    });

    it("UI-SUP-033 always sends format=EDISTRIBUCION as a parameter and the file as the body's only part", async () => {
      mutateAsync.mockResolvedValue(IMPORTED);
      const { result } = render(supplyWith({ canImportHourlyCurve: true }));

      await expect(result.current.actions.importHourlyCurve!.run(FILE)).resolves.toEqual({ ok: true, imported: IMPORTED });
      expect(mutateAsync).toHaveBeenCalledWith({ supplyId: SUPPLY_ID, params: { format: "EDISTRIBUCION" }, data: { file: FILE } });
    });

    it("UI-SUP-035 a stored file refreshes the supply's hourly months listing and every energy-metrics read of the supply", async () => {
      mutateAsync.mockResolvedValue(IMPORTED);
      const { result, queryClient } = render(supplyWith({ canImportHourlyCurve: true }));
      const invalidateQueries = vi.spyOn(queryClient, "invalidateQueries");

      await result.current.actions.importHourlyCurve!.run(FILE);

      expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: getGetSupplyDatadisConsumptionHourlyMonthsQueryKey(SUPPLY_ID) });
      // A prefix: the latest published month's read, and every other period's, match it.
      expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: getGetSupplyEnergyMetricsQueryKey(SUPPLY_ID) });
      expect(invalidateQueries).toHaveBeenCalledTimes(2);
    });

    it("UI-SUP-034 hands back the refusal and leaves the cache alone", async () => {
      const refusal = apiError(400, { code: "HOURLY_CURVE_FILE_HEADER_INVALID" });
      mutateAsync.mockRejectedValue(refusal);
      const { result, queryClient } = render(supplyWith({ canImportHourlyCurve: true }));
      const invalidateQueries = vi.spyOn(queryClient, "invalidateQueries");

      await expect(result.current.actions.importHourlyCurve!.run(FILE)).resolves.toEqual({ error: refusal });
      expect(invalidateQueries).not.toHaveBeenCalled();
    });
  });
});
