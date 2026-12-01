import type { SharingAgreementPartitionCoefficientResponse, SupplyReferenceResponse } from "../../api/models";
import { buildCoefficient, buildSupplyReference } from "../../test/fixtures";

/**
 * Fictional coefficients of a Comunidad Energética Benimaclet agreement, in the
 * states the coefficient lifecycle dialogs act on. The supplies are references
 * only; their CUPS use distributor code 0000, which no distributor holds.
 */

export const MURTA_FLAT_SUPPLY: SupplyReferenceResponse = buildSupplyReference({
  id: "s-benimaclet-11",
  code: "ES0000460110000134AN0F",
  name: "Vivienda Calle Murta 12, 3ª",
});

export const PLAZA_SHOP_SUPPLY: SupplyReferenceResponse = buildSupplyReference({
  id: "s-benimaclet-12",
  code: "ES0000460110000142AC0F",
  name: "Bajo comercial Plaza Benimaclet",
});

/** A supply with no name: the dialogs fall back to its CUPS. */
export const UNNAMED_BENIMACLET_SUPPLY: SupplyReferenceResponse = buildSupplyReference({
  id: "s-benimaclet-13",
  code: "ES0000460110000150GM0F",
});

export const BARON_FLAT_SUPPLY: SupplyReferenceResponse = buildSupplyReference({
  id: "s-benimaclet-14",
  code: "ES0000460110000169MR0F",
  name: "Vivienda Calle Barón de San Petrillo 4",
});

/** A bar leaving the agreement when the new one is first applied. */
export const BAR_LA_PLAZA_SUPPLY: SupplyReferenceResponse = buildSupplyReference({
  id: "s-benimaclet-15",
  code: "ES0000460110000177MD0F",
  name: "Bar La Plaza",
});

const share = 0.026316;

const pending = (id: string, supply: SupplyReferenceResponse) =>
  buildCoefficient({ coefficientId: id, supply, coefficient: share });

/** Waiting for the day the distributor applied them. */
export const PENDING_COEFFICIENTS: readonly [SharingAgreementPartitionCoefficientResponse, ...SharingAgreementPartitionCoefficientResponse[]] = [
  pending("c-1", MURTA_FLAT_SUPPLY),
  pending("c-2", PLAZA_SHOP_SUPPLY),
  pending("c-3", UNNAMED_BENIMACLET_SUPPLY),
  pending("c-4", BARON_FLAT_SUPPLY),
];

const applied = (id: string, supply: SupplyReferenceResponse, validFrom: string) =>
  buildCoefficient({ coefficientId: id, supply, coefficient: share, validFrom, applicationState: "APPLIED" });

/** Applied on 1 February 2026 and still in force. */
export const APPLIED_MURTA_COEFFICIENT = applied("c-1", MURTA_FLAT_SUPPLY, "2026-02-01T00:00:00Z");
export const APPLIED_PLAZA_COEFFICIENT = applied("c-2", PLAZA_SHOP_SUPPLY, "2026-02-01T00:00:00Z");
export const APPLIED_UNNAMED_COEFFICIENT = applied("c-3", UNNAMED_BENIMACLET_SUPPLY, "2026-02-01T00:00:00Z");

/** The same shop applied two weeks later, for a batch whose dates differ. */
export const LATER_APPLIED_PLAZA_COEFFICIENT = applied("c-2", PLAZA_SHOP_SUPPLY, "2026-02-15T00:00:00Z");

/** Applied in March 2025; the next agreement closes it on 1 February 2026. */
export const CLOSING_MURTA_COEFFICIENT: SharingAgreementPartitionCoefficientResponse = buildCoefficient({
  coefficientId: "c-1",
  supply: MURTA_FLAT_SUPPLY,
  coefficient: share,
  validFrom: "2025-03-01T00:00:00Z",
  applicationState: "APPLIED",
  endState: "DERIVED",
  endDate: "2026-02-01T00:00:00Z",
});
