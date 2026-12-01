import type { CommunityResponse } from "../../api/models";
import { buildCommunity } from "../../test/fixtures";

/**
 * Fictional communities for the stories. Each status-chip community carries the
 * fields its status is derived from: an admin, members, and being enabled.
 */

export const BENIMACLET_COMMUNITY: CommunityResponse = buildCommunity({
  id: "c-benimaclet",
  name: "Comunidad Energética Benimaclet",
  code: "CE-BENIMACLET",
  address: "Carrer de la Murta 12, 46020 València",
  adminNames: ["Lucía Ferrer Puig"],
  memberCount: 42,
  supplyPointCount: 47,
});

export const TORRENT_COMMUNITY: CommunityResponse = buildCommunity({
  id: "c-torrent",
  name: "Comunidad Energética de Torrent",
  code: "CE-TORRENT",
  address: "Avinguda del Vedat 31, 46900 Torrent",
  adminNames: ["Joan Martínez Soler"],
  memberCount: 28,
  supplyPointCount: 30,
});

export const SOL_DE_BENIMACLET_COMMUNITY: CommunityResponse = buildCommunity({
  id: "c-sol-benimaclet",
  name: "Sol de Benimaclet",
  code: "SOL-BENIMACLET",
  address: "Carrer del Doctor Vicent Zaragozá 5, 46020 València",
  adminNames: [],
  memberCount: 9,
  supplyPointCount: 9,
});

export const ALZIRA_COMMUNITY: CommunityResponse = buildCommunity({
  id: "c-alzira",
  name: "Coop. Solar de Alzira",
  code: "COOP-ALZIRA",
  address: "Plaça Major 3, 46600 Alzira",
  adminNames: ["Carmen Navarro Gil"],
  memberCount: 0,
  supplyPointCount: 0,
});

export const XATIVA_COMMUNITY: CommunityResponse = buildCommunity({
  id: "c-xativa",
  name: "Renovables de Xàtiva",
  code: "REN-XATIVA",
  address: "Albereda de Jaume I 20, 46800 Xàtiva",
  enabled: false,
  adminNames: ["Toni Esteve Cano"],
  memberCount: 15,
  supplyPointCount: 16,
});
