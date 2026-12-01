import type { PlantResponse } from "../../api/models";
import { buildPlant, buildPlantCapabilities, buildSupplyReference } from "../../test/fixtures";
import { TORRENT_COMMUNITY } from "./communities";
import { SPORTS_CENTRE_ROOF_SUPPLY } from "./supplies";

/**
 * Fictional production plants. A plant's CIL is its supply's CUPS plus a
 * three-digit generator number, and its regulatory code the CUPS plus "A001",
 * so neither can match a real installation.
 */

/** Polideportivo Municipal, as GET …/plants/{plantId} answers it. */
export const MUNICIPAL_SPORTS_PLANT: PlantResponse = buildPlant({
  id: "p-torrent-1",
  providerCode: "NE=34567890",
  regulatoryCode: `${SPORTS_CENTRE_ROOF_SUPPLY.code}A001`,
  cil: `${SPORTS_CENTRE_ROOF_SUPPLY.code}001`,
  name: "Polideportivo Municipal",
  address: "Avenida del Deporte 3, 46900 Torrent, Valencia",
  description: "Cubierta de la pista cubierta, orientación sur.",
  peakPowerKWp: 99.84,
  nominalPowerKW: 90,
  connectionDate: "2025-03-14",
  supply: buildSupplyReference({ id: SPORTS_CENTRE_ROOF_SUPPLY.id, code: SPORTS_CENTRE_ROOF_SUPPLY.code, name: SPORTS_CENTRE_ROOF_SUPPLY.name }),
  community: { id: TORRENT_COMMUNITY.id },
});

/** Planta Polideportivo's supply: the point its production is measured at. */
const SPORTS_PLANT_SUPPLY = buildSupplyReference({ id: "s-torrent-11", code: "ES0000460110000207YQ0F", name: "Polideportivo municipal" });

/** Planta Polideportivo, for a caller who may do everything with it. */
export const SPORTS_PLANT: PlantResponse = buildPlant({
  id: "p-torrent-2",
  providerCode: "HUAWEI-TOR-0012",
  regulatoryCode: `${SPORTS_PLANT_SUPPLY.code}A000`,
  cil: `${SPORTS_PLANT_SUPPLY.code}A01`,
  supply: SPORTS_PLANT_SUPPLY,
  name: "Planta Polideportivo",
  address: "Calle del Polideportivo 3, 46900 Torrent, Valencia",
  description: "Cubierta fotovoltaica del polideportivo municipal, 112 módulos de 410 W orientados al sur.",
  inverterProvider: "HUAWEI",
  peakPowerKWp: 45.6,
  nominalPowerKW: 40,
  connectionDate: "2024-03-12",
  community: { id: TORRENT_COMMUNITY.id },
  capabilities: buildPlantCapabilities({
    canRead: true,
    canManage: true,
    canListSharingAgreements: true,
    canManageSharingAgreements: true,
    canReadSupply: true,
  }),
});

/** The same plant for a caller who may not open its supply, and with no description. */
export const SPORTS_PLANT_SUPPLY_NOT_READABLE: PlantResponse = buildPlant({
  ...SPORTS_PLANT,
  description: null,
  capabilities: { ...SPORTS_PLANT.capabilities, canReadSupply: false },
});

/** A plant registered with only what is required: no codes, dates or description. */
export const SPARSE_SCHOOL_PLANT: PlantResponse = buildPlant({
  ...SPORTS_PLANT,
  id: "p-torrent-3",
  name: "Planta CEIP Lluís Vives",
  regulatoryCode: null,
  providerCode: "",
  connectionDate: null,
  description: null,
  peakPowerKWp: 22.4,
  nominalPowerKW: 20,
  cil: null,
});
