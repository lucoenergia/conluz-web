import type { SupplyResponse } from "../../api/models";
import { buildMemberRecord, buildSupply } from "../../test/fixtures";
import { BENIMACLET_COMMUNITY, TORRENT_COMMUNITY } from "./communities";

/**
 * Fictional supply points. The CUPS use distributor code 0000, which no
 * distributor holds, with valid control letters, so none can match a real
 * supply point.
 */

const BENIMACLET = { id: BENIMACLET_COMMUNITY.id, name: BENIMACLET_COMMUNITY.name };
const TORRENT = { id: TORRENT_COMMUNITY.id, name: TORRENT_COMMUNITY.name };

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

/** Lucía's home in Comunidad Energética de Torrent, as the detail header and the accordions show it. */
export const TORRENT_HOME_SUPPLY: SupplyResponse = buildSupply({
  id: "s-torrent-1",
  code: "ES0000460110000043EJ0F",
  name: "Casa de Lucía",
  address: "Calle del Sol 14, 46900 Torrent, Valencia",
  // The example reference of the Catastro's own documentation.
  addressRef: "9872023VH5797S0001WX",
  user: { id: "u-lucia-torrent" },
  ownerRecord: buildMemberRecord({ fullName: "Lucía Ferrer Puig", memberNumber: null, contactEmail: null }),
  community: TORRENT,
});

export const TORRENT_BAKERY_SUPPLY: SupplyResponse = buildSupply({
  id: "s-torrent-2",
  code: "ES0000460110000051EK0F",
  name: "Panadería Martínez",
  address: "Carrer de Sant Valerià 8, 46900 Torrent, Valencia",
  community: TORRENT,
});

export const TORRENT_ASSOCIATION_SUPPLY: SupplyResponse = buildSupply({
  id: "s-torrent-3",
  code: "ES0000460110000068TS0F",
  name: "Local de la asociación",
  address: "Plaza Mayor 2, 46900 Torrent, Valencia",
  community: TORRENT,
});

/** The supply Polideportivo Municipal's production is measured at. */
export const SPORTS_CENTRE_ROOF_SUPPLY: SupplyResponse = buildSupply({
  id: "s-torrent-4",
  code: "ES0000460110000076RT0F",
  name: "Cubierta del polideportivo",
  address: "Avenida del Deporte 3, 46900 Torrent, Valencia",
  community: TORRENT,
  plant: { id: "p-torrent-1", name: "Polideportivo Municipal" },
});

export const MUNICIPAL_SCHOOL_SUPPLY: SupplyResponse = buildSupply({
  id: "s-torrent-5",
  code: "ES0000460110000084RP0F",
  name: "Escuela municipal",
  address: "Carrer de l'Escola 1, 46900 Torrent, Valencia",
  community: TORRENT,
});

export const NEIGHBOURHOOD_BAKERY_SUPPLY: SupplyResponse = buildSupply({
  id: "s-torrent-6",
  code: "ES0000460110000092RQ0F",
  name: "Panadería del barrio",
  address: "Carrer de Sant Valerià 10, 46900 Torrent, Valencia",
  community: TORRENT,
});

/** A supply its owner never named: lists fall back to its CUPS. */
export const UNNAMED_SUPPLY: SupplyResponse = buildSupply({
  id: "s-torrent-7",
  code: "ES0000460110000100WR0F",
  address: "Carrer del Pare Méndez 21, 46900 Torrent, Valencia",
  community: TORRENT,
});

/** Another member's supply, as a community admin opens it. */
export const ANDRES_HOME_SUPPLY: SupplyResponse = buildSupply({
  id: "s-torrent-8",
  code: "ES0000460110000118WL0F",
  name: "Casa de Andrés",
  address: "Carrer de Ramón y Cajal 5, 46900 Torrent, Valencia",
  community: TORRENT,
  ownerRecord: buildMemberRecord({ fullName: "Andrés Navarro Pons", memberNumber: 1, contactEmail: null }),
});

/** Disabled and unnamed: it left the community on 15 July 2026, and no one named it. */
export const DISABLED_PLAZA_MAYOR_SUPPLY: SupplyResponse = buildSupply({
  id: "s-torrent-9",
  code: "ES0000460110000185MV0F",
  address: "Plaza Mayor 2, 46900 Torrent, Valencia",
  enabled: false,
  statusEffectiveDate: "2026-07-15",
  community: TORRENT,
});

/** Disabled before status changes were dated: when it left is not recorded. */
export const UNDATED_DISABLED_SUPPLY: SupplyResponse = buildSupply({
  ...DISABLED_PLAZA_MAYOR_SUPPLY,
  id: "s-torrent-11",
  code: "ES0000460110000198YF0F",
  address: "Carrer de Valencia 5, 46900 Torrent, Valencia",
  statusEffectiveDate: null,
});

/** Planta Polideportivo's own supply, held by Lucía, as the supply detail shows it. */
export const PLANT_ROOF_SUPPLY: SupplyResponse = buildSupply({
  ...TORRENT_HOME_SUPPLY,
  id: "s-torrent-10",
  code: "ES0000460110000193YW0F",
  name: "Cubierta del polideportivo",
  plant: { id: "p-torrent-2", name: "Planta Polideportivo" },
});
