import type { PlantResponse } from "../../api/models";
import { buildPlant, buildSupplyReference } from "../../test/fixtures";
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
