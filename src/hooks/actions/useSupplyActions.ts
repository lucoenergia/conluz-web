import { useMutation, useQueryClient } from "@tanstack/react-query";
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
import {
  ImportSupplyHourlyCurveFormat,
  type CreatePlantBody,
  type ImportSupplyHourlyCurveResponse,
  type MembershipResponse,
  type PlantResponse,
  type SupplyResponse,
  type SupplyTimeSeriesPurgeResponse,
  type UpdateSupplyBody,
} from "../../api/models";
import { useActiveCommunity } from "../../context/community.context";
import { DENIED, outcomeFromResource, type CapabilityOutcome } from "../permissions";
import { grant, type MaybeAction } from "./action";
import { isStaleSupplyStatusRefusal, supplyDeletionRefusal } from "../../errors/supplyErrors";
import { withParsedBlobErrorBody } from "../../errors/blobErrorBody";
import { downloadSupplyHourlyCurveFile } from "../../pages/supply-points/downloadSupplyHourlyCurveFile";
import { triggerBrowserDownload } from "../../utils/triggerBrowserDownload";

/**
 * What the caller may do with one supply.
 *
 * `edit`, `enable`, `disable` and `correctStatusDate` share `canEdit`, because
 * the backend answers them with one flag -- its doc reads "update, enable or
 * disable this supply", and the correction takes the same guard
 * (lucoenergia/conluz#647). A screen cannot offer edit-but-not-disable, and
 * pretending otherwise here would invent a rule the API does not have. Each
 * status action is also handed out only where it applies (#472): `disable` to
 * an enabled supply that is not a plant's own supply, which the backend always
 * refuses (SUPPLY_HAS_PLANTS); `enable` to a disabled one; `correctStatusDate`
 * to one with a recorded status change to correct.
 *
 * `createPlant` gates on the supply's own `canCreatePlant`, not on the
 * community's `canCreatePlants`. The community flag's doc is explicit that it is
 * "necessary but not sufficient for any particular supply"; this is the one that
 * answers for this supply.
 *
 * `remove` gates on the supply's own `canDelete` (lucoenergia/conluz#412). It
 * hands back the refusal rather than `false`: a supply with a plant or a
 * sharing agreement's coefficients is refused with a code the screen words on
 * its own (#290). A deletion hands back how the purge of the supply's data
 * went (lucoenergia/conluz#656): the supply is gone whatever it says.
 *
 * `transferOwnership` gates on the supply's own `canTransferOwnership`
 * (lucoenergia/conluz#585), which only a community admin of the supply's
 * community holds -- never its owner.
 *
 * `downloadHourlyCurve` gates on the supply's own `canRead`
 * (lucoenergia/conluz#636): the raw hourly curve opens to whoever may read the
 * supply's figures, its owner or an admin of its community, disabled supplies
 * included (#457).
 *
 * `importHourlyCurve` gates on the supply's own `canImportHourlyCurve`
 * (lucoenergia/conluz#643), which only a community admin of the supply's
 * community holds -- never its owner (#463).
 */
export type SupplyDeleteResult = { ok: true; purge: SupplyTimeSeriesPurgeResponse } | { error: unknown };

/**
 * Editing a supply: success, or the refusal itself rather than `false`. A
 * refused CUPS is shown on its input (lucoenergia/conluz#532), so the screen
 * needs the code.
 */
export type SupplyEditResult = { ok: true } | { error: unknown };

/**
 * Changing a supply's status, or correcting the date of its last change: the
 * supply as it now stands, or the refusal itself. A refused date is shown on
 * its input, so the screen needs the code.
 */
export type SupplyStatusResult = { ok: true; supply: SupplyResponse } | { error: unknown };

/**
 * Making another member the supply's owner (lucoenergia/conluz#585, #423): the
 * chosen membership, whose personal ID is sent and whose account's reads are
 * refreshed, and the day the holder changed at the distributor (YYYY-MM-DD).
 */
export interface SupplyTransferRequest {
  newOwner: Pick<MembershipResponse, "personalId" | "user">;
  effectiveDate: string;
}

/**
 * Transferring a supply: the supply with its new owner, or the refusal itself.
 * A refused date or owner is shown on its input, so the screen needs the code.
 */
export type SupplyTransferResult = { ok: true; supply: SupplyResponse } | { error: unknown };

/**
 * Downloading one month of the supply's hourly Datadis curve: saved, or the
 * refusal itself, its Blob body already parsed, for the screen to word.
 */
export type SupplyHourlyCurveDownloadResult = { ok: true } | { error: unknown };

/**
 * Uploading a distributor's hourly curve file: what the server stored, or the
 * refusal itself, for the screen to word line by line.
 */
export type SupplyHourlyCurveImportResult = { ok: true; imported: ImportSupplyHourlyCurveResponse } | { error: unknown };

export interface SupplyRowActions {
  actions: {
    edit: MaybeAction<[UpdateSupplyBody], SupplyEditResult>;
    /** The first day of the new status, YYYY-MM-DD (lucoenergia/conluz#647). */
    enable: MaybeAction<[effectiveDate: string], SupplyStatusResult>;
    disable: MaybeAction<[effectiveDate: string], SupplyStatusResult>;
    /** The corrected first day of the current status, YYYY-MM-DD. */
    correctStatusDate: MaybeAction<[effectiveDate: string], SupplyStatusResult>;
    createPlant: MaybeAction<[CreatePlantBody], PlantResponse | undefined>;
    remove: MaybeAction<[], SupplyDeleteResult>;
    transferOwnership: MaybeAction<[SupplyTransferRequest], SupplyTransferResult>;
    /** The month as YYYY-MM. */
    downloadHourlyCurve: MaybeAction<[month: string], SupplyHourlyCurveDownloadResult>;
    /** An e-distribución hourly CSV, the only format there is (#463). */
    importHourlyCurve: MaybeAction<[file: File], SupplyHourlyCurveImportResult>;
  };
  outcomes: {
    edit: CapabilityOutcome;
    enable: CapabilityOutcome;
    disable: CapabilityOutcome;
    correctStatusDate: CapabilityOutcome;
    createPlant: CapabilityOutcome;
    remove: CapabilityOutcome;
    transferOwnership: CapabilityOutcome;
    downloadHourlyCurve: CapabilityOutcome;
    importHourlyCurve: CapabilityOutcome;
  };
}

export interface SupplyActions {
  /** See useMembershipActions for why this is a plain function and not a hook. */
  forSupply: (supply: SupplyResponse | undefined) => SupplyRowActions;
}

export function useSupplyActions(): SupplyActions {
  const queryClient = useQueryClient();
  const activeCommunityId = useActiveCommunity();

  const updateMutation = useUpdateSupply();
  const enableMutation = useEnableSupply();
  const disableMutation = useDisableSupply();
  const correctStatusDateMutation = useCorrectSupplyStatusDate();
  const createPlantMutation = useCreatePlant();
  const deleteMutation = useDeleteSupply();
  const transferMutation = useTransferSupplyOwnership();
  const importHourlyCurveMutation = useImportSupplyHourlyCurve();
  // Not a generated hook: the generated getSupplyDatadisConsumptionHourlyCsv
  // discards Content-Disposition, so the file goes through AXIOS_INSTANCE
  // directly. It is an action anyway, as the surplus claim file is: canRead
  // decides it.
  const downloadHourlyCurveMutation = useMutation({
    mutationFn: (variables: { supplyId: string; cups: string; month: string }) =>
      downloadSupplyHourlyCurveFile(variables.supplyId, variables.cups, variables.month),
  });

  // The pages these replace call their own query's refetch() instead, which
  // only refreshes the list the caller happens to be looking at. Invalidating
  // the keys is the house convention (AGENTS.md, "Invalidation is explicit") and
  // also refreshes the detail page and any other mounted reader.
  const invalidateSupply = (supplyId: string, ownerId: string | undefined) => {
    queryClient.invalidateQueries({ queryKey: getGetSupplyQueryKey(supplyId) });
    invalidateLists(ownerId);
  };

  // The listings that show the supply: the community's, and its owner's -- the
  // member's supplies reached from the members screen (?personId=).
  const invalidateLists = (ownerId: string | undefined) => {
    // No params: the key is a prefix, so every page and filter variant matches.
    queryClient.invalidateQueries({ queryKey: getGetAllSuppliesQueryKey(activeCommunityId ?? "") });
    if (ownerId) queryClient.invalidateQueries({ queryKey: getGetSuppliesByUserIdQueryKey(ownerId) });
  };

  // Everything that names or counts a supply once it is gone. The detail is
  // never refetched: that could only answer 404. Where nobody reads it, it is
  // dropped. Where somebody does -- the detail page, which is leaving -- it is
  // only marked stale: dropping a query its page still watches makes the page
  // fetch it again before the navigation lands.
  const forgetSupply = (supplyId: string, ownerId: string | undefined) => {
    const communityId = activeCommunityId ?? "";
    queryClient.removeQueries({ queryKey: getGetSupplyQueryKey(supplyId), type: "inactive" });
    queryClient.invalidateQueries({ queryKey: getGetSupplyQueryKey(supplyId), refetchType: "none" });
    invalidateLists(ownerId);
    // CommunityResponse.supplyPointCount, read by the communities page and the
    // platform overview.
    queryClient.invalidateQueries({ queryKey: getGetAllCommunitiesQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetCommunityByIdQueryKey(communityId) });
    if (ownerId) {
      // Prefixes over every period: the owner's metrics count their supplies.
      queryClient.invalidateQueries({ queryKey: getGetMembershipEnergyMetricsQueryKey(communityId, ownerId) });
      queryClient.invalidateQueries({ queryKey: getGetMembershipMonthlyConsumptionQueryKey(communityId, ownerId) });
    }
  };

  // Everything a transfer changes for one of the two owners: the supplies they
  // own, and every figure of their membership, which counts the supply's whole
  // history for its owner -- months before the transfer included.
  const invalidateOwnerReads = (ownerId: string) => {
    const communityId = activeCommunityId ?? "";
    queryClient.invalidateQueries({ queryKey: getGetSuppliesByUserIdQueryKey(ownerId) });
    // Prefixes over every period.
    queryClient.invalidateQueries({ queryKey: getGetMembershipEnergyMetricsQueryKey(communityId, ownerId) });
    queryClient.invalidateQueries({ queryKey: getGetMembershipMonthlyConsumptionQueryKey(communityId, ownerId) });
    queryClient.invalidateQueries({ queryKey: getGetMembershipDailyConsumptionQueryKey(communityId, ownerId) });
    queryClient.invalidateQueries({ queryKey: getGetMembershipHourlyConsumptionQueryKey(communityId, ownerId) });
    queryClient.invalidateQueries({ queryKey: getGetMembershipHourlyProfileQueryKey(communityId, ownerId) });
    queryClient.invalidateQueries({ queryKey: getGetMembershipPaybackQueryKey(communityId, ownerId) });
  };

  // Everything a status change moves (#472): the supply and its lists, every
  // figure of its owner's membership, the community's figures and the
  // supply's own, since each counts the supply only while it is in its
  // community. Prefixes over every period.
  const invalidateStatusChange = (supplyId: string, ownerId: string | undefined) => {
    const communityId = activeCommunityId ?? "";
    // The owner's supplies come with the rest of their reads: invalidated
    // twice, the listing would be fetched twice.
    invalidateSupply(supplyId, undefined);
    if (ownerId) invalidateOwnerReads(ownerId);
    queryClient.invalidateQueries({ queryKey: getGetCommunityEnergyMetricsQueryKey(communityId) });
    queryClient.invalidateQueries({ queryKey: getGetCommunityHourlyEnergySeriesQueryKey(communityId) });
    queryClient.invalidateQueries({ queryKey: getGetCommunityDailyEnergySeriesQueryKey(communityId) });
    queryClient.invalidateQueries({ queryKey: getGetCommunityMonthlyEnergySeriesQueryKey(communityId) });
    queryClient.invalidateQueries({ queryKey: getGetSupplyEnergyMetricsQueryKey(supplyId) });
    queryClient.invalidateQueries({ queryKey: getGetSupplyEnergyTodayQueryKey(supplyId) });
    queryClient.invalidateQueries({ queryKey: getGetSupplyHourlyConsumptionQueryKey(supplyId) });
    queryClient.invalidateQueries({ queryKey: getGetSupplyDailyConsumptionQueryKey(supplyId) });
    queryClient.invalidateQueries({ queryKey: getGetSupplyMonthlyConsumptionQueryKey(supplyId) });
    queryClient.invalidateQueries({ queryKey: getGetSupplyYearlyConsumptionQueryKey(supplyId) });
  };

  // One status change or correction, shared by the three actions.
  const changeStatus = async (
    call: () => Promise<SupplyResponse>,
    supplyId: string,
    ownerId: string | undefined,
  ): Promise<SupplyStatusResult> => {
    try {
      const changed = await call();
      invalidateStatusChange(supplyId, ownerId);
      return { ok: true, supply: changed };
    } catch (error) {
      // The supply already had another status than the screen showed: read
      // it again, so the screen catches up.
      if (isStaleSupplyStatusRefusal(error)) invalidateSupply(supplyId, ownerId);
      return { error };
    }
  };

  // A status action applies only in the state it changes: offered elsewhere,
  // it could only be refused.
  const whenApplies = (outcome: CapabilityOutcome, applies: boolean): CapabilityOutcome =>
    outcome.state === "allowed" && !applies ? DENIED : outcome;

  return {
    forSupply: (supply) => {
      const supplyId = supply?.id ?? "";
      const ownerId = supply?.user?.id;
      const capabilities = supply?.capabilities;

      const edit = outcomeFromResource(capabilities, "canEdit");
      const enable = whenApplies(edit, supply?.enabled === false);
      // A plant's own supply is always refused (SUPPLY_HAS_PLANTS), read from
      // the same reference that marks it (UI-SUP-012).
      const disable = whenApplies(edit, supply?.enabled === true && !supply.plant);
      const correctStatusDate = whenApplies(edit, !!supply?.statusEffectiveDate);
      const createPlant = outcomeFromResource(capabilities, "canCreatePlant");
      const remove = outcomeFromResource(capabilities, "canDelete");
      const transferOwnership = outcomeFromResource(capabilities, "canTransferOwnership");
      const read = outcomeFromResource(capabilities, "canRead");
      const importHourlyCurve = outcomeFromResource(capabilities, "canImportHourlyCurve");

      return {
        actions: {
          edit: grant(
            edit,
            async (data: UpdateSupplyBody): Promise<SupplyEditResult> => {
              try {
                await updateMutation.mutateAsync({ supplyId, data });
                invalidateSupply(supplyId, ownerId);
                return { ok: true };
              } catch (error) {
                return { error };
              }
            },
            updateMutation.isPending,
          ),
          enable: grant(
            enable,
            (effectiveDate: string) =>
              changeStatus(() => enableMutation.mutateAsync({ supplyId, data: { effectiveDate } }), supplyId, ownerId),
            enableMutation.isPending,
          ),
          disable: grant(
            disable,
            (effectiveDate: string) =>
              changeStatus(() => disableMutation.mutateAsync({ supplyId, data: { effectiveDate } }), supplyId, ownerId),
            disableMutation.isPending,
          ),
          correctStatusDate: grant(
            correctStatusDate,
            (effectiveDate: string) =>
              changeStatus(
                () => correctStatusDateMutation.mutateAsync({ supplyId, data: { effectiveDate } }),
                supplyId,
                ownerId,
              ),
            correctStatusDateMutation.isPending,
          ),
          createPlant: grant(
            createPlant,
            async (data: CreatePlantBody) => {
              try {
                const plant = await createPlantMutation.mutateAsync({ data });
                queryClient.invalidateQueries({
                  queryKey: getGetAllPlantsQueryKey(activeCommunityId ?? ""),
                });
                // The supply now has a plant, which its own response reports.
                invalidateSupply(supplyId, ownerId);
                return plant;
              } catch {
                return undefined;
              }
            },
            createPlantMutation.isPending,
          ),
          remove: grant(
            remove,
            async (): Promise<SupplyDeleteResult> => {
              try {
                const { purge } = await deleteMutation.mutateAsync({ supplyId });
                forgetSupply(supplyId, ownerId);
                return { ok: true, purge };
              } catch (error) {
                // A 404 is a supply somebody else already deleted: the reads
                // that show it are as stale as after a successful delete.
                if (supplyDeletionRefusal(error) === "not-found") forgetSupply(supplyId, ownerId);
                return { error };
              }
            },
            deleteMutation.isPending,
          ),
          transferOwnership: grant(
            transferOwnership,
            async ({ newOwner, effectiveDate }: SupplyTransferRequest): Promise<SupplyTransferResult> => {
              try {
                const transferred = await transferMutation.mutateAsync({
                  supplyId,
                  data: { newOwnerPersonalId: newOwner.personalId, effectiveDate },
                });
                // The previous owner is the one this supply was read with,
                // before the request; both owners' reads change (#423).
                invalidateSupply(supplyId, undefined);
                if (ownerId) invalidateOwnerReads(ownerId);
                invalidateOwnerReads(newOwner.user.id);
                return { ok: true, supply: transferred };
              } catch (error) {
                return { error };
              }
            },
            transferMutation.isPending,
          ),
          downloadHourlyCurve: grant(
            read,
            async (month: string): Promise<SupplyHourlyCurveDownloadResult> => {
              try {
                const { blob, filename } = await downloadHourlyCurveMutation.mutateAsync({
                  supplyId,
                  cups: supply?.code ?? "",
                  month,
                });
                triggerBrowserDownload(blob, filename);
                return { ok: true };
              } catch (error) {
                // The request asks for a Blob, so a refusal's typed body is a Blob too.
                return { error: await withParsedBlobErrorBody(error) };
              }
            },
            downloadHourlyCurveMutation.isPending,
          ),
          importHourlyCurve: grant(
            importHourlyCurve,
            async (file: File): Promise<SupplyHourlyCurveImportResult> => {
              try {
                const imported = await importHourlyCurveMutation.mutateAsync({
                  supplyId,
                  params: { format: ImportSupplyHourlyCurveFormat.EDISTRIBUCION },
                  data: { file },
                });
                // The months the download offers, and every figure of the
                // supply: its latest published month and any other period
                // the stored hours fall in. No params: the key is a prefix.
                queryClient.invalidateQueries({ queryKey: getGetSupplyDatadisConsumptionHourlyMonthsQueryKey(supplyId) });
                queryClient.invalidateQueries({ queryKey: getGetSupplyEnergyMetricsQueryKey(supplyId) });
                return { ok: true, imported };
              } catch (error) {
                return { error };
              }
            },
            importHourlyCurveMutation.isPending,
          ),
        },
        outcomes: {
          edit,
          enable,
          disable,
          correctStatusDate,
          createPlant,
          remove,
          transferOwnership,
          downloadHourlyCurve: read,
          importHourlyCurve,
        },
      };
    },
  };
}
