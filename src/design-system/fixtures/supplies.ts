import type { SupplyResponse } from "../../api/models";
import { buildSupply } from "../../test/fixtures";
import { BENIMACLET_COMMUNITY } from "./communities";

/**
 * Fictional supply points. The CUPS use distributor code 0000, which no
 * distributor holds, with valid control letters, so none can match a real
 * supply point.
 */

const BENIMACLET = { id: BENIMACLET_COMMUNITY.id, name: BENIMACLET_COMMUNITY.name };

export const HOME_SUPPLY: SupplyResponse = buildSupply({
  id: "s-1",
  code: "ES0000460110000014KF0F",
  name: "Casa de Lucía",
  address: "Carrer de la Murta 12, 46020 València",
  community: BENIMACLET,
});

export const COOPERATIVE_SUPPLY: SupplyResponse = buildSupply({
  id: "s-2",
  code: "ES0000460110000027KC0F",
  name: "Local de la cooperativa",
  address: "Carrer de Barón de San Petrillo 18, 46020 València",
  community: BENIMACLET,
});

/** Disabled: the old warehouse no longer takes part in the community. */
export const OLD_WAREHOUSE_SUPPLY: SupplyResponse = buildSupply({
  id: "s-3",
  code: "ES0000460110000035EM0F",
  name: "Nave antigua",
  address: "Camí de Vera 9, 46022 València",
  community: BENIMACLET,
  enabled: false,
});
