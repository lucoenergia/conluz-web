/**
 * The only place a generated mutation hook may be imported.
 *
 * A generated mutation hook next to a button is a decision not taken: nothing
 * in the import says who may press it, so the answer was whatever the author
 * happened to remember. Here every mutation is paired with the capability the
 * backend answers on, and an action the caller may not perform is not returned
 * at all -- so a screen cannot render a control for one it did not receive.
 *
 * A lint rule enforces the boundary (GENERATED_MUTATION_HOOKS in
 * eslint.config.js, fed by a list regenerated with the Orval client), and
 * src/contracts/mutationHooks.spec.ts enforces that every one of the API's
 * non-GET operations has a recorded decision -- whether or not it has an action
 * hook yet.
 *
 * Queries are not restricted. Read through the generated hooks as before,
 * subject to the community-scope wrappers.
 */
export { type Action, type MaybeAction, type ActionBundle, grant, ungated } from "./action";

export {
  useCommunityActions,
  type CommunityAdminRowActions,
  type CommunityWriteResult,
  type ConfigureDatadisResult,
  type DatadisToggleResult,
} from "./useCommunityActions";
export {
  useInvitationActions,
  type InvitationAcceptanceResult,
  type InvitationInspectionResult,
} from "./useInvitationActions";
export {
  useMembershipActions,
  type EditMemberRecordResult,
  type MembershipActions,
  type MembershipRef,
  type MembershipRowActions,
  type MembershipWriteResult,
} from "./useMembershipActions";
export { usePlantActions, type HuaweiWriteResult, type PlantDeleteResult } from "./usePlantActions";
export {
  usePlatformAdminActions,
  type PlatformAdminActions,
  type PlatformAdminRowActions,
  type PlatformAdminWriteResult,
  type PlatformInvitationSentResult,
} from "./usePlatformAdminActions";
export { usePlatformActions } from "./usePlatformActions";
export { useProfileActions } from "./useProfileActions";
export { useSessionActions } from "./useSessionActions";
export {
  useSharingAgreementActions,
  type SharingAgreementActions,
  type SharingAgreementRowActions,
  type SharingAgreementFileUploadResult,
  type SharingAgreementUpdateResult,
} from "./useSharingAgreementActions";
export {
  buildSharingAgreementUpdateBody,
  type SharingAgreementMetadata,
  type SharingAgreementMetadataEdits,
} from "./sharingAgreementUpdateBody";
export {
  useSharingAgreementCoefficientActions,
  type SharingAgreementCoefficientActions,
  type SharingAgreementCoefficientRowActions,
  type CoefficientActivationResult,
  type ReplaceCoefficientsResult,
} from "./useSharingAgreementCoefficientActions";
export {
  useSupplyActions,
  type SupplyDeleteResult,
  type SupplyEditResult,
  type SupplyHourlyCurveDownloadResult,
  type SupplyHourlyCurveImportResult,
  type SupplyStatusResult,
} from "./useSupplyActions";
