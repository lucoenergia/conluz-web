import type {
  PartitionCoefficientResponse,
  SharingAgreementPartitionCoefficientResponse,
  SharingAgreementReferenceResponse,
  SupplyReferenceResponse,
} from "../../api/models";
import type { SharingAgreementNextStep } from "../../pages/production/selectSharingAgreementNextStep";
import type { InForceAgreementPower, RowComparisonView } from "../../pages/production/sharingAgreementComparison";
import { selectSharingAgreementLifecycleView, type LifecycleView } from "../../pages/production/sharingAgreementLifecycle";
import {
  buildActiveCoefficient,
  buildCoefficient,
  buildSharingAgreementReference,
  buildSupplyReference,
} from "../../test/fixtures";
import { BENIMACLET_COMMUNITY } from "./communities";

/**
 * A fictional Planta Polideportivo sharing agreement in Comunidad Energética
 * Benimaclet, across its lifecycle: the supplies it shares among, its rows as
 * a draft, mid-application and superseded, and the supplies that leave it.
 * The CUPS use distributor code 0000, which no distributor holds.
 */

/** The agreement in force before the one being authored. */
export const PUBLISHED_2025_AGREEMENT: SharingAgreementReferenceResponse = buildSharingAgreementReference({
  id: "sa-2025",
  name: "Reparto 2025 · Planta Polideportivo",
  status: "PUBLISHED",
});

/** A second agreement in force, which some outgoing supplies come from. */
export const AUTUMN_EXTENSION_AGREEMENT: SharingAgreementReferenceResponse = buildSharingAgreementReference({
  id: "sa-2025b",
  name: "Ampliación otoño 2025",
  status: "PUBLISHED",
});

export const FERRER_HOUSE_SUPPLY: SupplyReferenceResponse = buildSupplyReference({
  id: "s-benimaclet-21",
  code: "ES0000460110000215FR0F",
  name: "Casa Ferrer · C/ Sant Vicent 12",
});
export const BAR_LA_PLACA_SUPPLY: SupplyReferenceResponse = buildSupplyReference({
  id: "s-benimaclet-22",
  code: "ES0000460110000223FD0F",
  name: "Bar La Plaça",
});
export const UNNAMED_SHARING_SUPPLY: SupplyReferenceResponse = buildSupplyReference({ id: "s-benimaclet-23", code: "ES0000460110000231FV0F" });
export const ESCOLA_SUPPLY: SupplyReferenceResponse = buildSupplyReference({
  id: "s-benimaclet-24",
  code: "ES0000460110000240PA0F",
  name: "Escuela Infantil Els Xiquets",
});
/** New to the plant: no coefficient in force. */
export const NEW_UNNAMED_SUPPLY: SupplyReferenceResponse = buildSupplyReference({ id: "s-benimaclet-25", code: "ES0000460110000258PK0F" });
export const MOLINA_SHOP_SUPPLY: SupplyReferenceResponse = buildSupplyReference({
  id: "s-benimaclet-26",
  code: "ES0000460110000266DY0F",
  name: "Comercio Hnos. Molina",
});
export const SANT_JOSEP_BAKERY_SUPPLY: SupplyReferenceResponse = buildSupplyReference({
  id: "s-benimaclet-27",
  code: "ES0000460110000274DZ0F",
  name: "Panadería Sant Josep",
});
export const UNNAMED_OUTGOING_SUPPLY: SupplyReferenceResponse = buildSupplyReference({ id: "s-benimaclet-28", code: "ES0000460110000282DE0F" });

/** The coefficient a supply has had in force since the 2025 agreement applied, on 1 February 2025. */
const inForce2025 = (coefficient: number) => ({ coefficient, sharingAgreement: PUBLISHED_2025_AGREEMENT, validFrom: "2025-01-31T23:00:00Z" });

const row = (overrides: Partial<SharingAgreementPartitionCoefficientResponse>) => buildCoefficient({ coefficient: 0.25, ...overrides });

/** A PUBLISHED agreement mid-application: some points dated, one still on the 2025 coefficient, one new to the plant. */
export const PUBLISHED_APPLYING_ROWS: SharingAgreementPartitionCoefficientResponse[] = [
  row({ coefficientId: "c1", supply: FERRER_HOUSE_SUPPLY, validFrom: "2026-03-31T22:00:00Z", applicationState: "APPLIED" }),
  row({ coefficientId: "c2", supply: BAR_LA_PLACA_SUPPLY, coefficient: 0.208333, validFrom: "2026-03-31T22:00:00Z", applicationState: "APPLIED" }),
  row({ coefficientId: "c3", supply: UNNAMED_SHARING_SUPPLY, coefficient: 0.208333, currentCoefficient: inForce2025(0.2) }),
  row({ coefficientId: "c4", supply: NEW_UNNAMED_SUPPLY, coefficient: 0.116667 }),
];

/** A SUPERSEDED agreement: every row is closed, by hand or by the succeeding agreement. */
export const SUPERSEDED_ROWS: SharingAgreementPartitionCoefficientResponse[] = [
  row({
    coefficientId: "c11",
    supply: FERRER_HOUSE_SUPPLY,
    coefficient: 0.3,
    validFrom: "2025-01-31T23:00:00Z",
    validTo: "2026-03-31T22:00:00Z",
    applicationState: "APPLIED",
    endState: "DERIVED",
    endDate: "2026-03-31T22:00:00Z",
  }),
  row({
    coefficientId: "c12",
    supply: BAR_LA_PLACA_SUPPLY,
    coefficient: 0.35,
    validFrom: "2025-01-31T23:00:00Z",
    validTo: "2026-03-31T22:00:00Z",
    applicationState: "APPLIED",
    endState: "DERIVED",
    endDate: "2026-03-31T22:00:00Z",
  }),
  row({
    coefficientId: "c13",
    supply: ESCOLA_SUPPLY,
    coefficient: 0.35,
    validFrom: "2025-01-31T23:00:00Z",
    validTo: "2025-11-29T23:00:00Z",
    applicationState: "APPLIED",
    endState: "CLOSED",
    endDate: "2025-11-29T23:00:00Z",
  }),
];

/** The 2025 agreement's power, as the comparison reads it. */
const POWER_2025: InForceAgreementPower = { status: "success", nominalPowerKW: 40 };

/** A DRAFT compared against what is in force today, each row with its comparison. */
export const DRAFT_ROWS: { row: SharingAgreementPartitionCoefficientResponse; comparison: RowComparisonView }[] = [
  {
    row: row({ coefficientId: "c21", supply: FERRER_HOUSE_SUPPLY, currentCoefficient: inForce2025(0.22) }),
    comparison: { kind: "inForce", coefficient: 0.22, power: POWER_2025 },
  },
  {
    row: row({ coefficientId: "c22", supply: BAR_LA_PLACA_SUPPLY, coefficient: 0.2, currentCoefficient: inForce2025(0.2) }),
    comparison: { kind: "inForce", coefficient: 0.2, power: POWER_2025 },
  },
  {
    row: row({ coefficientId: "c23", supply: UNNAMED_SHARING_SUPPLY, coefficient: 0.175, currentCoefficient: inForce2025(0.208333) }),
    comparison: { kind: "inForce", coefficient: 0.208333, power: POWER_2025 },
  },
  { row: row({ coefficientId: "c24", supply: NEW_UNNAMED_SUPPLY, coefficient: 0.375 }), comparison: { kind: "new" } },
];

/** A published row: applied when it has a date, pending otherwise, and the coefficient in force it replaces. */
const applicationRow = (
  coefficientId: string,
  supply: SupplyReferenceResponse,
  coefficient: number,
  validFrom: string | null,
  current: number | null,
) =>
  buildCoefficient({
    coefficientId,
    supply,
    coefficient,
    validFrom,
    applicationState: validFrom ? "APPLIED" : "PENDING",
    currentCoefficient: current === null ? null : inForce2025(current),
  });

const APRIL_1 = "2026-03-31T22:00:00Z";
const APRIL_3 = "2026-04-02T22:00:00Z";

/** Three points applied on 1 April, three pending: one keeps its 2025 coefficient, two are new. */
export const APPLICATION_NEW_SUPPLY_PENDING: SharingAgreementPartitionCoefficientResponse[] = [
  applicationRow("c1", FERRER_HOUSE_SUPPLY, 0.25, APRIL_1, 0.22),
  applicationRow("c2", BAR_LA_PLACA_SUPPLY, 0.2, APRIL_1, 0.2),
  applicationRow("c3", UNNAMED_SHARING_SUPPLY, 0.15, APRIL_1, 0.18),
  applicationRow("c4", ESCOLA_SUPPLY, 0.15, null, 0.16),
  applicationRow("c5", NEW_UNNAMED_SUPPLY, 0.125, null, null),
  applicationRow("c6", MOLINA_SHOP_SUPPLY, 0.125, null, null),
];

/** Five points applied over two days; the one pending keeps its 2025 coefficient meanwhile. */
export const APPLICATION_KEEP_PREVIOUS: SharingAgreementPartitionCoefficientResponse[] = [
  applicationRow("c1", FERRER_HOUSE_SUPPLY, 0.25, APRIL_1, 0.22),
  applicationRow("c2", BAR_LA_PLACA_SUPPLY, 0.2, APRIL_1, 0.2),
  applicationRow("c3", UNNAMED_SHARING_SUPPLY, 0.15, APRIL_1, 0.18),
  applicationRow("c4", ESCOLA_SUPPLY, 0.15, APRIL_3, 0.16),
  applicationRow("c5", NEW_UNNAMED_SUPPLY, 0.125, APRIL_3, 0.12),
  applicationRow("c6", MOLINA_SHOP_SUPPLY, 0.125, null, 0.12),
];

/** Published, and no point applied yet. */
export const APPLICATION_NONE_APPLIED: SharingAgreementPartitionCoefficientResponse[] = [
  applicationRow("c1", FERRER_HOUSE_SUPPLY, 0.4, null, 0.35),
  applicationRow("c2", BAR_LA_PLACA_SUPPLY, 0.35, null, 0.35),
  applicationRow("c3", UNNAMED_SHARING_SUPPLY, 0.25, null, 0.3),
];

/** Supplies in force today that the new agreement leaves out; they always come from PUBLISHED agreements. */
export const OUTGOING_COEFFICIENTS: PartitionCoefficientResponse[] = [
  buildActiveCoefficient({
    id: "p1",
    supply: SANT_JOSEP_BAKERY_SUPPLY,
    community: { id: BENIMACLET_COMMUNITY.id, name: BENIMACLET_COMMUNITY.name },
    plant: { id: "p-benimaclet-1", name: "Planta Polideportivo" },
    sharingAgreement: PUBLISHED_2025_AGREEMENT,
    coefficient: 0.08,
    validFrom: "2025-01-31T23:00:00Z",
    createdAt: "2025-01-20T10:00:00Z",
  }),
  buildActiveCoefficient({
    id: "p2",
    supply: UNNAMED_OUTGOING_SUPPLY,
    community: { id: BENIMACLET_COMMUNITY.id, name: BENIMACLET_COMMUNITY.name },
    plant: { id: "p-benimaclet-1", name: "Planta Polideportivo" },
    sharingAgreement: AUTUMN_EXTENSION_AGREEMENT,
    coefficient: 0.041667,
    validFrom: "2025-01-31T23:00:00Z",
    createdAt: "2025-01-20T10:00:00Z",
  }),
];

const view = (nextStep: SharingAgreementNextStep, status: "DRAFT" | "PUBLISHED" | "SUPERSEDED") =>
  selectSharingAgreementLifecycleView(nextStep, status);

/**
 * The lifecycle views the agreement detail shows at each step. They come from
 * the app's own selector, fed the next-step states the page derives
 * (selectSharingAgreementNextStep), so the copy never drifts.
 */
export const LIFECYCLE_VIEWS = {
  defineEmpty: view({ kind: "AUTHOR_COEFFICIENTS", blockedReason: "NO_COEFFICIENTS" }, "DRAFT"),
  defineIncomplete: view({ kind: "AUTHOR_COEFFICIENTS", blockedReason: "SUM_MISMATCH", deltaMillionths: 79126 }, "DRAFT"),
  generateAndSend: view({ kind: "GENERATE_AND_SEND", canGenerate: true }, "DRAFT"),
  generateNoCau: view({ kind: "GENERATE_AND_SEND", canGenerate: false, blockedReason: "NO_REGULATORY_CODE" }, "DRAFT"),
  recordDates: view({ kind: "RECORD_APPLICATION_DATES", pendingCount: 3, totalCount: 9, hasPendingWithoutCurrent: true }, "PUBLISHED"),
  allDone: view({ kind: "ALL_DONE", totalCount: 6 }, "PUBLISHED"),
  closed: view({ kind: "NONE" }, "SUPERSEDED"),
} satisfies Record<string, LifecycleView>;
