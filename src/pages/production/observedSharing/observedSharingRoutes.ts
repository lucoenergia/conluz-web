/** Where a plant's observed sharing lives, within its sharing agreements. */
export const observedSharingPath = (plantId: string) => `/plants/${plantId}/sharing-agreements/observed`;

/** One agreement's observation, a slice of the plant's. */
export const agreementObservationPath = (plantId: string, sharingAgreementId: string) =>
  `${observedSharingPath(plantId)}/${sharingAgreementId}`;

/** The id of an agreement observation's anomalies, where "Ver anomalías" leads. */
export const OBSERVED_ANOMALIES_ANCHOR = "anomalias";

/** The id of an agreement observation's unattributed production, where "Ver desglose" leads (UI-AGR-039). */
export const UNATTRIBUTED_PRODUCTION_ANCHOR = "produccion-no-atribuida";
