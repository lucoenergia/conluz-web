import type { PartitionCoefficientResponse } from "../../api/models";
import { buildActiveCoefficient, buildPartitionCoefficientCapabilities } from "../../test/fixtures";
import { TORRENT_COMMUNITY } from "./communities";
import { TORRENT_HOME_SUPPLY } from "./supplies";

/**
 * Casa de Lucía's coefficient history, shaped like GET
 * …/supplies/{supplyId}/partition-coefficients: three periods in Planta
 * Polideportivo, and one in a school's plant whose agreement the caller may
 * not open.
 */

const supply = { id: TORRENT_HOME_SUPPLY.id, code: TORRENT_HOME_SUPPLY.code, name: TORRENT_HOME_SUPPLY.name };
const community = { id: TORRENT_COMMUNITY.id, name: TORRENT_COMMUNITY.name };
const SPORTS_PLANT = { id: "p-torrent-2", name: "Planta Polideportivo" };
const SCHOOL_PLANT = { id: "p-torrent-3", name: "Planta CEIP Lluís Vives" };

const period = (overrides: Partial<PartitionCoefficientResponse>): PartitionCoefficientResponse =>
  buildActiveCoefficient({
    supply,
    community,
    plant: SPORTS_PLANT,
    createdAt: "2024-01-01T00:00:00Z",
    capabilities: buildPartitionCoefficientCapabilities({ canReadSharingAgreement: true }),
    validTo: null,
    ...overrides,
  });

/** The agreement in force in Planta Polideportivo. */
export const CURRENT_SPORTS_AGREEMENT_ID = "sa-3";

export const SINGLE_PLANT_HISTORY: PartitionCoefficientResponse[] = [
  period({
    id: "p1",
    coefficient: 0.1,
    validFrom: "2023-01-01T00:00:00Z",
    validTo: "2024-01-01T00:00:00Z",
    sharingAgreement: { id: "sa-1", name: "Reparto inicial 2023", status: "SUPERSEDED" },
  }),
  period({
    id: "p2",
    coefficient: 0.15,
    validFrom: "2024-01-01T00:00:00Z",
    validTo: "2025-06-01T00:00:00Z",
    sharingAgreement: { id: "sa-2", name: "Reparto 2024", status: "SUPERSEDED" },
  }),
  period({
    id: "p3",
    coefficient: 0.2,
    validFrom: "2025-06-01T00:00:00Z",
    sharingAgreement: { id: CURRENT_SPORTS_AGREEMENT_ID, name: "Reparto 2025 · Planta Polideportivo", status: "PUBLISHED" },
  }),
];

export const TWO_PLANT_HISTORY: PartitionCoefficientResponse[] = [
  ...SINGLE_PLANT_HISTORY,
  period({
    id: "p4",
    plant: SCHOOL_PLANT,
    coefficient: 0.0825,
    validFrom: "2024-09-01T00:00:00Z",
    sharingAgreement: { id: "sa-9", name: "Reparto escolar 2024", status: "PUBLISHED" },
    capabilities: buildPartitionCoefficientCapabilities({ canReadSharingAgreement: false }),
  }),
];
