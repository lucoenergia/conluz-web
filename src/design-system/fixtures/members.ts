import type { MemberResponse, MembershipResponse, UserResponse } from "../../api/models";
import { buildMember, buildMembership, buildUser } from "../../test/fixtures";
import { BENIMACLET_COMMUNITY, TORRENT_COMMUNITY } from "./communities";

/** Fictional members of Comunidad Energética Benimaclet, and the users the stories show. */

const BENIMACLET = { id: BENIMACLET_COMMUNITY.id, name: BENIMACLET_COMMUNITY.name };

export const LUCIA_MEMBER: MemberResponse = buildMember({
  id: "m-1",
  user: { id: "u-lucia" },
  community: BENIMACLET,
  role: "COMMUNITY_ADMIN",
  personalId: "00000001R",
  fullName: "Lucía Ferrer Puig",
  memberNumber: 1,
  contactEmail: "lucia.ferrer@correo.es",
  address: "Carrer de la Murta 12, 46020 València",
  acceptedAt: "2026-02-03T09:15:00Z",
});

export const JOAN_MEMBER: MemberResponse = buildMember({
  id: "m-2",
  user: { id: "u-joan" },
  community: BENIMACLET,
  personalId: "00000002W",
  fullName: "Joan Martínez Soler",
  memberNumber: 2,
  contactEmail: "joan.martinez@correo.es",
  address: "Carrer de Sant Josep de Calassanç 7, 46020 València",
  acceptedAt: "2026-02-10T17:40:00Z",
});

export const CARMEN_MEMBER: MemberResponse = buildMember({
  id: "m-3",
  user: { id: "u-carmen" },
  community: BENIMACLET,
  personalId: "00000003A",
  fullName: "Carmen Navarro Gil",
  memberNumber: 3,
  contactEmail: "carmen.navarro@correo.es",
  address: "Carrer d'Emili Baró 44, 46020 València",
  acceptedAt: "2026-03-01T11:05:00Z",
  enabled: false,
});

/** Invited, not yet accepted, with a long contact email. */
export const AMPARO_MEMBER: MemberResponse = buildMember({
  id: "m-4",
  user: { id: "u-amparo" },
  community: BENIMACLET,
  personalId: "12345678Z",
  fullName: "Amparo Domínguez Llorens",
  memberNumber: 4,
  contactEmail: "amparo.dominguez.llorens.cooperativa@telefonica.net",
  invitedAt: "2026-11-20T10:00:00Z",
  invitationExpiresAt: "2026-12-04T10:00:00Z",
});

/** An admin with no contact email, so they cannot be invited. */
export const TONI_MEMBER: MemberResponse = buildMember({
  id: "m-5",
  user: { id: "u-toni" },
  community: BENIMACLET,
  role: "COMMUNITY_ADMIN",
  personalId: "X1234567L",
  fullName: "Toni Esteve Cano",
  memberNumber: 5,
});

/** A platform admin, as the platform's user list shows them. */
export const VICENT_USER: UserResponse = buildUser({
  id: "u-1",
  personalId: "00000006Y",
  number: 6,
  fullName: "Vicent Ribes Climent",
  email: "vicent.ribes@correo.es",
  isPlatformAdmin: true,
});

/** The signed-in user the profile menu names. */
export const LUCIA_USER: UserResponse = buildUser({
  id: "u-lucia",
  personalId: "00000001R",
  number: 1,
  fullName: "Lucía Ferrer",
  email: "lucia.ferrer@example.org",
});

/**
 * Members of Comunidad Energética de Torrent that a supply's owner can be
 * chosen from: natural persons, a company and a local entity.
 */
export const ANDRES_MEMBERSHIP: MembershipResponse = buildMembership({
  id: "ms-torrent-1",
  user: { id: "u-andres" },
  communityId: TORRENT_COMMUNITY.id,
  personalId: "12345678Z",
  fullName: "Andrés Navarro Pons",
  memberNumber: 1,
});

export const LUCIA_MARTI_MEMBERSHIP: MembershipResponse = buildMembership({
  id: "ms-torrent-2",
  user: { id: "u-lucia-marti" },
  communityId: TORRENT_COMMUNITY.id,
  personalId: "23456789D",
  fullName: "Lucía Ferrer Martí",
  memberNumber: 2,
});

export const SOLER_BAKERY_MEMBERSHIP: MembershipResponse = buildMembership({
  id: "ms-torrent-3",
  user: { id: "u-soler-bakery" },
  communityId: TORRENT_COMMUNITY.id,
  personalId: "B98765432",
  fullName: "Panadería Hermanos Soler, S.L.",
  memberNumber: 3,
});

/** A local entity. Its tax ID uses municipality code 999, which no municipality holds. */
export const ALCASSER_COUNCIL_MEMBERSHIP: MembershipResponse = buildMembership({
  id: "ms-torrent-4",
  user: { id: "u-alcasser-council" },
  communityId: TORRENT_COMMUNITY.id,
  personalId: "P4699900I",
  fullName: "Ayuntamiento de Alcàsser",
  memberNumber: 4,
});

/** Who a supply's owner can be changed to, in roster order. */
export const OWNER_ROSTER: MembershipResponse[] = [
  ANDRES_MEMBERSHIP,
  LUCIA_MARTI_MEMBERSHIP,
  SOLER_BAKERY_MEMBERSHIP,
  ALCASSER_COUNCIL_MEMBERSHIP,
];
