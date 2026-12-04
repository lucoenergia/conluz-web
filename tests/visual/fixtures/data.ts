import type {
  CommunityAdminResponse,
  CommunityContactResponse,
  CommunityDailyEnergyBucketResponse,
  CommunityEnergyMetricsResponse,
  GetDatadisConfigResponse,
  GetHuaweiConfigResponse,
  GetShellyConfigResponse,
  MembershipDailyConsumptionBucketResponse,
  MembershipEnergyMetricsResponse,
  SupplyConsumptionBucketResponse,
  SupplyEnergyMetricsResponse,
  MembershipHourlyConsumptionBucketResponse,
  MembershipHourlyProfileResponse,
  MembershipMonthlyConsumptionBucketResponse,
  MembershipPaybackResponse,
  MemberRecordResponse,
  MembershipResponse,
  PartitionCoefficientResponse,
  PlantDailyEnergyBucketResponse,
  PlantEnergyMetricsResponse,
  PlantInverterPowerPointResponse,
  PlantInverterProductionTodayResponse,
  PlantMonthlyEnergyBucketResponse,
  PlantResponse,
  PlantSharingObservationResponse,
  PlatformAdminResponse,
  PlatformCapabilitiesResponse,
  SendInvitationsResponse,
  CoefficientDatesEffectsResponse,
  SharingAgreementObservationResponse,
  SharingAgreementObservationSummaryResponse,
  SharingAgreementPartitionCoefficientResponse,
  SharingAgreementResponse,
  SupplyAssignedPowerPointResponse,
  SupplyProductionTodayResponse,
  SupplyReferenceResponse,
  SupplyResponse,
  PlantSurplusClaimDayResponse,
  PlantSurplusClaimResponse,
} from "../../../src/api/models";

// ---------------------------------------------------------------------------
// Fixed fixtures — these values NEVER change between runs
// ---------------------------------------------------------------------------

export const FIXED_TOKEN = "test-jwt-token-for-visual-regression";

/**
 * The browser clock for pages that render "today" (the chart date filter on the
 * plant and supply detail pages). Noon UTC, so the calendar day is the same in
 * any timezone a test host is likely to run in. Later than every fixture date.
 */
export const FIXED_NOW = new Date("2026-09-15T12:00:00Z");

export const FIXED_SUPPLY_ID = "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee";

/** Stable community UUID used in all member/community-admin fixtures. */
export const FIXED_COMMUNITY_ID = "cccccccc-dddd-eeee-ffff-000000000001";

// ---------------------------------------------------------------------------
// Capabilities
//
// Every response the backend returns now carries what the caller may do with
// it, and the app reads only that -- never a role or the platform-admin flag.
// These fixtures therefore decide what each baseline can see, so they mirror
// the backend's answers per role instead of granting everything: a fixture that
// said "true" everywhere would make every gating baseline pass without proving
// anything.
//
// Two rules from the backend worth keeping in view here:
//   - a platform admin gets no community operational data by virtue of the
//     flag, so FIXED_PLATFORM_ADMIN_USER has full platform capabilities and no
//     membership at all;
//   - canUpdate/canEnable/canDisable on a community are platform-wide
//     decisions, so a community admin does not get them.
// ---------------------------------------------------------------------------

const NO_PLATFORM_CAPABILITIES: PlatformCapabilitiesResponse = {
  canCreateCommunity: false,
  canListUsers: false,
  canAdministerPlatform: false,
  canListPlatformAdmins: false,
  canInvitePlatformAdmins: false,
  canSyncPrices: false,
};

/**
 * An active community admin's platform capabilities: none of the platform's own,
 * but canListUsers, which UserAccessPolicy.canList grants to anyone who
 * administers at least one community.
 */
const COMMUNITY_ADMIN_PLATFORM_CAPABILITIES: PlatformCapabilitiesResponse = {
  ...NO_PLATFORM_CAPABILITIES,
  canListUsers: true,
};

const FULL_PLATFORM_CAPABILITIES: PlatformCapabilitiesResponse = {
  canCreateCommunity: true,
  canListUsers: true,
  canAdministerPlatform: true,
  canListPlatformAdmins: true,
  canInvitePlatformAdmins: true,
  canSyncPrices: true,
};

/**
 * What somebody else's user record offers a caller who administers neither the
 * platform nor any community of theirs: nothing. FIXED_USER_2 belongs to no
 * community, so this is every caller but a platform admin.
 */
export const UNMANAGEABLE_USER_CAPABILITIES = {
  canRead: true,
  canRevokePlatformAdmin: false,
  canListSupplies: false,
};

/** What an ordinary caller may do with their own user record. */
const OWN_USER_CAPABILITIES = {
  canRead: true,
  canRevokePlatformAdmin: false,
  canListSupplies: true,
};

/**
 * What a platform admin may do with somebody else's user record.
 *
 * Exported because the route mocks have to serve it conditionally: what a
 * caller may do with another user's record depends on who is asking, so the
 * record cannot carry one fixed answer for every caller.
 */
export const MANAGED_USER_CAPABILITIES = {
  canRead: true,
  canRevokePlatformAdmin: false,
  canListSupplies: false,
};

/** Membership, without administration. */
export const MEMBER_COMMUNITY_CAPABILITIES = {
  canRead: true,
  canUpdate: false,
  canEnable: false,
  canDisable: false,
  canManage: false,
  canManageMemberships: false,
  canManageMembershipInvestment: false,
  canRegisterMembers: false,
  canInviteMembers: false,
  canManageAdmins: false,
  canListPlants: true,
  canCreatePlants: false,
  canReadProduction: true,
  canListSupplies: true,
};

/** Administration of one community, which is not platform administration. */
export const COMMUNITY_ADMIN_CAPABILITIES = {
  ...MEMBER_COMMUNITY_CAPABILITIES,
  canManage: true,
  canManageMemberships: true,
  canManageMembershipInvestment: true,
  canRegisterMembers: true,
  canInviteMembers: true,
  canCreatePlants: true,
};

/**
 * A supply as its owner sees it: readable, and its coefficients with it --
 * they describe the owner's own share -- but not editable. canEdit is the
 * narrower flag by its own documentation, and this is the pairing that shows
 * it: the member keeps the coefficient panel and loses the actions menu.
 */
export const OWNER_SUPPLY_CAPABILITIES = {
  canRead: true,
  canEdit: false,
  canDelete: false,
  canReadPartitionCoefficients: true,
  canCreatePlant: false,
  canTransferOwnership: false,
  canImportHourlyCurve: false,
};

/** The same supply as an admin of its community sees it. */
export const COMMUNITY_ADMIN_SUPPLY_CAPABILITIES = {
  ...OWNER_SUPPLY_CAPABILITIES,
  canEdit: true,
  canDelete: true,
  canCreatePlant: true,
  canTransferOwnership: true,
  canImportHourlyCurve: true,
};

/**
 * A plant as a plain member of its community sees it: listing plants is open to
 * any member, and nothing else is. canListSharingAgreements is admin-only by
 * its own documentation, and canReadSupply says whether following the supply
 * reference would succeed -- for a member it would not.
 */
export const MEMBER_PLANT_CAPABILITIES = {
  canRead: true,
  canManage: false,
  canListSharingAgreements: false,
  canManageSharingAgreements: false,
  canReadSupply: false,
};

/** The same plant as an admin of its community sees it. */
export const COMMUNITY_ADMIN_PLANT_CAPABILITIES = {
  ...MEMBER_PLANT_CAPABILITIES,
  canManage: true,
  canListSharingAgreements: true,
  canManageSharingAgreements: true,
  canReadSupply: true,
};

/**
 * Reaching an agreement at all needs the plant's canListSharingAgreements,
 * which is admin-only, so there is no member shape here to split off: a member
 * never gets as far as one.
 */
const SHARING_AGREEMENT_CAPABILITIES = { canRead: true, canManage: true };

/**
 * A community as a platform admin who is not one of its members sees it: the
 * platform-wide decisions, and none of the membership ones. This is what makes
 * the platform dashboard baseline honest -- listing communities is a platform
 * right, reading their production is not.
 *
 * canManageMemberships is NOT one of them, despite a platform admin seeing every
 * community: MembershipAccessPolicy.canManageMemberships has no platform-admin
 * bypass (lucoenergia/conluz#446). The roster belongs to the community's own
 * admins, so it stays false, as it is in the member shape.
 *
 * canManageAdmins is a platform admin's alone (lucoenergia/conluz#395): it is
 * what offers "Gestionar administradores" in the communities row menu and opens
 * the community's admins page (#276).
 */
export const PLATFORM_VIEW_COMMUNITY_CAPABILITIES = {
  ...MEMBER_COMMUNITY_CAPABILITIES,
  canUpdate: true,
  canEnable: true,
  canDisable: true,
  canManageAdmins: true,
  canListPlants: false,
  canReadProduction: false,
  canListSupplies: false,
};

/**
 * Member fixture — belongs to FIXED_COMMUNITY_ID as COMMUNITY_MEMBER.
 * Use for: the member home view, supply-points, supply-detail, supply modal tests.
 */
export const FIXED_MEMBER_USER = {
  id: "11111111-2222-3333-4444-555555555555",
  personalId: "12345678A",
  number: 1,
  fullName: "María García López",
  address: "Calle Mayor, 1",
  email: "admin@conluz.test",
  phoneNumber: "600000001",
  enabled: true,
  mustChangePassword: false,
  isPlatformAdmin: false,
  memberships: { [FIXED_COMMUNITY_ID]: "COMMUNITY_MEMBER" },
  capabilities: OWN_USER_CAPABILITIES,
  platformCapabilities: NO_PLATFORM_CAPABILITIES,
  suspendedMemberships: [],
};

/**
 * Community-admin fixture — belongs to FIXED_COMMUNITY_ID as COMMUNITY_ADMIN.
 * Use for: sharing-agreements list tests (populated/empty/filtered) — see file header.
 */
export const FIXED_COMMUNITY_ADMIN_USER = {
  id: "55555555-6666-7777-8888-999999999999",
  personalId: "87654321B",
  number: 2,
  fullName: "Pedro Sánchez Ruiz",
  address: "Avenida del Parque, 42",
  email: "pedro@conluz.test",
  phoneNumber: "600000002",
  enabled: true,
  mustChangePassword: false,
  isPlatformAdmin: false,
  memberships: { [FIXED_COMMUNITY_ID]: "COMMUNITY_ADMIN" },
  capabilities: OWN_USER_CAPABILITIES,
  platformCapabilities: COMMUNITY_ADMIN_PLATFORM_CAPABILITIES,
  suspendedMemberships: [],
};

/**
 * Platform-admin fixture — no community memberships, isPlatformAdmin=true.
 * Use for: /platform (platform welcome), the communities and /platform-admins.
 */
export const FIXED_PLATFORM_ADMIN_USER = {
  id: "33333333-4444-5555-6666-777777777777",
  personalId: "11111111C",
  number: 3,
  fullName: "María García López",
  address: "Calle Mayor, 1",
  email: "platform@conluz.test",
  phoneNumber: "600000003",
  enabled: true,
  mustChangePassword: false,
  isPlatformAdmin: true,
  memberships: {},
  capabilities: OWN_USER_CAPABILITIES,
  platformCapabilities: FULL_PLATFORM_CAPABILITIES,
  suspendedMemberships: [],
};

/**
 * No-community fixture — not a platform admin and no memberships.
 * resolveLandingRoute sends this user to /no-community.
 * Use for: /no-community screen.
 */
export const FIXED_NO_COMMUNITY_USER = {
  id: "44444444-5555-6666-7777-888888888888",
  personalId: "22222222D",
  number: 4,
  fullName: "Ana Martínez García",
  address: "Calle Secundaria, 2",
  email: "nocommunity@conluz.test",
  phoneNumber: "600000004",
  enabled: true,
  mustChangePassword: false,
  isPlatformAdmin: false,
  memberships: {},
  capabilities: OWN_USER_CAPABILITIES,
  platformCapabilities: NO_PLATFORM_CAPABILITIES,
  suspendedMemberships: [],
};

/**
 * Suspended-person fixture (#480) — no active membership, and two communities
 * that suspended them, one with a long name to wrap.
 * Use for: /no-community with the suspension notices.
 */
export const FIXED_SUSPENDED_USER = {
  ...FIXED_NO_COMMUNITY_USER,
  suspendedMemberships: [
    { community: { id: "community-suspended-1", name: "Comunidad Energética Renovable del Valle Alto de la Sierra" } },
    { community: { id: "community-suspended-2", name: "Sol del Norte" } },
  ],
};

/**
 * FIXED_MEMBER_USER, suspended by another community as well (#480).
 * Use for: the community switch's suspended entry.
 */
export const FIXED_MEMBER_SUSPENDED_ELSEWHERE_USER = {
  ...FIXED_MEMBER_USER,
  suspendedMemberships: [
    { community: { id: "community-suspended-1", name: "Comunidad Energética Renovable del Valle Alto de la Sierra" } },
  ],
};

/** Secondary user shown in list responses — not the logged-in user. */
export const FIXED_USER_2 = {
  id: "22222222-3333-4444-5555-666666666666",
  personalId: "87654321B",
  number: 2,
  fullName: "Pedro Sánchez Ruiz",
  address: "Avenida del Parque, 42",
  email: "pedro@conluz.test",
  phoneNumber: "600000002",
  enabled: true,
  isPlatformAdmin: false,
  memberships: {},
  capabilities: MANAGED_USER_CAPABILITIES,
};

/**
 * Named separately because `SupplyResponse.name` is nullable, so specs that
 * select on it cannot pass the field straight to a locator. The constant keeps
 * one source of truth without casting the null away.
 */
export const FIXED_SUPPLY_NAME = "Casa Principal";

/**
 * A user's member record in FIXED_COMMUNITY_ID, as a supply carries its owner's
 * (`ownerRecord`, lucoenergia/conluz#448). The account's values, so the supply
 * screens show the same owner as before.
 */
type FixtureUser = Pick<typeof FIXED_USER_2, "id" | "personalId" | "fullName" | "number" | "email" | "address" | "phoneNumber">;

function ownerRecordOf(user: FixtureUser): MemberRecordResponse {
  return {
    fullName: user.fullName,
    memberNumber: user.number,
    contactEmail: user.email,
    address: user.address,
    phoneNumber: user.phoneNumber,
  };
}

export const FIXED_SUPPLY: SupplyResponse = {
  id: FIXED_SUPPLY_ID,
  code: "ES0021000000000000AA",
  name: FIXED_SUPPLY_NAME,
  address: "Calle Mayor, 1, 28001 Madrid",
  addressRef: "ESC D PTA 1",
  enabled: true,
  statusEffectiveDate: null,
  contract: { validDateFrom: "2024-01-01" },
  distributor: { name: "Iberdrola", code: "2", pointType: 5 },
  shelly: null,
  plant: null,
  user: { id: FIXED_MEMBER_USER.id },
  ownerRecord: ownerRecordOf(FIXED_MEMBER_USER),
  // The active-community guard compares this with the selected community; a
  // supply without one is never foreign, so omitting it would quietly disable
  // the guard in every baseline.
  community: { id: FIXED_COMMUNITY_ID, name: "Sol Común" },
  capabilities: OWNER_SUPPLY_CAPABILITIES,
};

export const FIXED_SUPPLY_2: SupplyResponse = {
  id: "bbbbbbbb-cccc-dddd-eeee-ffffffffffff",
  code: "ES0021000000000000BB",
  name: "Garaje",
  address: "Calle Mayor, 1, Sótano, 28001 Madrid",
  addressRef: "",
  enabled: false,
  statusEffectiveDate: null,
  contract: { validDateFrom: "2024-03-15" },
  distributor: { name: "Endesa", code: "1", pointType: 3 },
  shelly: null,
  plant: null,
  user: { id: FIXED_MEMBER_USER.id },
  ownerRecord: ownerRecordOf(FIXED_MEMBER_USER),
  // The active-community guard compares this with the selected community; a
  // supply without one is never foreign, so omitting it would quietly disable
  // the guard in every baseline.
  community: { id: FIXED_COMMUNITY_ID, name: "Sol Común" },
  capabilities: OWNER_SUPPLY_CAPABILITIES,
};

/**
 * A supply the community admin owns in FIXED_COMMUNITY_ID: the caller who has
 * both home views (#197). Served only by mockCommunityAdminOwnsSupply, so the
 * admin persona owns nothing everywhere else.
 */
export const FIXED_ADMIN_OWNED_SUPPLY: SupplyResponse = {
  id: "cccccccc-dddd-eeee-ffff-000000000000",
  code: "ES0021000000000000CC",
  name: "Casa de Pedro",
  address: "Avenida del Parque, 42, 28002 Madrid",
  addressRef: "",
  enabled: true,
  statusEffectiveDate: null,
  contract: { validDateFrom: "2024-02-01" },
  distributor: { name: "Iberdrola", code: "2", pointType: 5 },
  shelly: null,
  plant: null,
  user: { id: FIXED_COMMUNITY_ADMIN_USER.id },
  ownerRecord: ownerRecordOf(FIXED_COMMUNITY_ADMIN_USER),
  community: { id: FIXED_COMMUNITY_ID, name: "Sol Común" },
  capabilities: OWNER_SUPPLY_CAPABILITIES,
};

/** A community the caller is NOT working in, for the cross-community assertions. */
export const OTHER_COMMUNITY_ID = "cccccccc-dddd-eeee-ffff-000000000002";

/**
 * A supply in another of the caller's communities.
 *
 * Only reachable through a user-scoped listing, which is the one endpoint that
 * can legitimately answer with more than one community: GET
 * /users/{userId}/supplies returns what the caller may read, and somebody
 * administering two communities may read both. The community-scoped listing
 * carries its communityId in the path and cannot return this row at all, so
 * putting it there would test a response the backend cannot produce.
 */
export const FIXED_SUPPLY_OTHER_COMMUNITY: SupplyResponse = {
  ...FIXED_SUPPLY,
  id: "eeeeeeee-ffff-0000-1111-222222222222",
  code: "ES0021000000000000ZZ",
  name: "Casa en otra comunidad",
  community: { id: OTHER_COMMUNITY_ID, name: "Vecinos del Sur" },
};

export const PAGED_SUPPLIES = {
  items: [FIXED_SUPPLY, FIXED_SUPPLY_2],
  size: 10000,
  totalElements: 2,
  totalPages: 1,
  number: 0,
};

export const PAGED_USERS = {
  // Include a platform admin so the Users page baseline exercises both the
  // platform-admin indicator (FIXED_PLATFORM_ADMIN_USER) and a plain row (FIXED_USER_2).
  items: [FIXED_PLATFORM_ADMIN_USER, FIXED_USER_2],
  size: 10,
  totalElements: 2,
  totalPages: 1,
  number: 0,
};

/**
 * Rich community fixtures for the platform dashboard baseline. Deterministic
 * values chosen to cover every derived signal:
 *   - Activa (enabled, members, admins): Luco de Jiloca, Barrio del Sol
 *   - Sin admin (no adminNames):          Vega Baja
 *   - Sin usuarios (memberCount 0):        Monte Alto
 *   - Deshabilitada (enabled false):       Río Verde
 */
export const DASHBOARD_COMMUNITIES = [
  { id: "c1", name: "Luco de Jiloca", code: "LDJ", enabled: true, adminNames: ["Ana Gil"], memberCount: 38, supplyPointCount: 42, capabilities: PLATFORM_VIEW_COMMUNITY_CAPABILITIES },
  { id: "c2", name: "Barrio del Sol", code: "BDS", enabled: true, adminNames: ["Luis Mora"], memberCount: 21, supplyPointCount: 24, capabilities: PLATFORM_VIEW_COMMUNITY_CAPABILITIES },
  { id: "c3", name: "Vega Baja", code: "VGB", enabled: true, adminNames: [], memberCount: 12, supplyPointCount: 8, capabilities: PLATFORM_VIEW_COMMUNITY_CAPABILITIES },
  { id: "c4", name: "Monte Alto", code: "MTA", enabled: true, adminNames: ["Sara Ruiz"], memberCount: 0, supplyPointCount: 3, capabilities: PLATFORM_VIEW_COMMUNITY_CAPABILITIES },
  { id: "c5", name: "Río Verde", code: "RVD", enabled: false, adminNames: ["Paco Díaz"], memberCount: 5, supplyPointCount: 2, capabilities: PLATFORM_VIEW_COMMUNITY_CAPABILITIES },
];

export const EMPTY_PRODUCTION: unknown[] = [];

/** Stable plant UUID used by the sharing-agreements baselines. */
export const FIXED_PLANT_ID = "dddddddd-eeee-ffff-0000-111111111111";
// A second plant the same supply also participates in. Only the coefficient
// history needs it, so it has no PlantResponse fixture of its own.
export const SECOND_PLANT_ID = "dddddddd-eeee-ffff-0000-222222222222";

export const FIXED_PLANT: PlantResponse = {
  id: FIXED_PLANT_ID,
  providerCode: "HWI-001",
  regulatoryCode: "ES1234567890123456AB1F",
  cil: "ES0031405000000001AB1F001",
  name: "Planta Solar Norte",
  address: "Polígono Industrial Norte, Nave 3",
  description: "Instalación fotovoltaica comunitaria",
  inverterProvider: "HUAWEI",
  peakPowerKWp: 120.5,
  nominalPowerKW: 100,
  connectionDate: "2023-05-10",
  // Required and non-nullable on PlantResponse: a plant always produces onto a
  // supply, so a fixture without one described a response the backend cannot
  // return. It is a reference, not the supply itself -- PlantDetailHeader shows
  // the CUPS either way and links it only on canReadSupply.
  supply: {
    id: FIXED_SUPPLY_ID,
    code: "ES0031300806333002ET0F",
    name: "Casa de Luco",
  },
  // The guard in usePlantInActiveCommunity compares this with the selected
  // community; without it the guard is silently inert in every plant baseline.
  community: { id: FIXED_COMMUNITY_ID },
  // Overwritten per caller by asPlantCaller in routes.ts. The admin shape is
  // the default so a route that forgets to re-stamp it keeps today's baseline
  // rather than quietly emptying a screen.
  capabilities: COMMUNITY_ADMIN_PLANT_CAPABILITIES,
};

export const PAGED_PLANTS = {
  items: [FIXED_PLANT],
  size: 10000,
  totalElements: 1,
  totalPages: 1,
  number: 0,
};

/**
 * Three agreements, one per status, so the populated baseline exercises every chip/badge colour.
 *
 * `file`: the DRAFT agreement carries a populated file on purpose — a draft
 * whose coefficients started from an imported TXT is the common case (every
 * agreement whose reparto came from outside Conluz), not an edge case, so the
 * canonical draft baselines below show file-panel state B (with its
 * subordinate Generar/Importar actions), not state A. State A (no file yet)
 * gets its own dedicated fixture and baseline (NO_FILE_DRAFT_AGREEMENT).
 */
export const FIXED_SHARING_AGREEMENTS = [
  {
    id: "eeeeeeee-ffff-0000-1111-222222222222",
    plantId: FIXED_PLANT_ID,
    name: "Reparto vecinos bloque A",
    notes: "Coeficientes acordados en la asamblea anual de la comunidad.",
    status: "PUBLISHED",
    distributorFileSentOn: null,
    nominalPowerKW: 120.5,
    createdAt: "2024-06-15T10:00:00Z",
    createdBy: FIXED_COMMUNITY_ADMIN_USER.id,
    file: { id: "file-published", filename: "ES1234567890123456AB1F_2024.txt", uploadedAt: "2024-06-20T09:15:00Z" },
    capabilities: SHARING_AGREEMENT_CAPABILITIES,
  },
  {
    id: "ffffffff-0000-1111-2222-333333333333",
    plantId: FIXED_PLANT_ID,
    name: "Reparto ampliación bloque B",
    notes: "Pendiente de revisión antes de publicarse.",
    status: "DRAFT",
    distributorFileSentOn: null,
    nominalPowerKW: 45,
    createdAt: "2024-09-01T09:30:00Z",
    createdBy: FIXED_COMMUNITY_ADMIN_USER.id,
    file: { id: "file-draft", filename: "ES1234567890123456AB1F_2025.txt", uploadedAt: "2025-01-10T08:00:00Z" },
    capabilities: SHARING_AGREEMENT_CAPABILITIES,
  },
  {
    id: "00000000-1111-2222-3333-444444444444",
    plantId: FIXED_PLANT_ID,
    name: "Reparto original 2022",
    notes: "Sustituido por el acuerdo vigente tras la ampliación de potencia.",
    status: "SUPERSEDED",
    distributorFileSentOn: null,
    nominalPowerKW: 80,
    createdAt: "2022-02-01T08:00:00Z",
    createdBy: null,
    file: null,
    capabilities: SHARING_AGREEMENT_CAPABILITIES,
  },
];

/** State A (no file, DRAFT) needs its own fixture, since the canonical DRAFT_AGREEMENT above now has a file. */
export const NO_FILE_DRAFT_AGREEMENT = { ...FIXED_SHARING_AGREEMENTS[1], file: null };

/**
 * A second agreement with coefficients in force, beside the published one in
 * the list. Two PUBLISHED agreements in force at once is the legitimate state
 * during a distributor activation transition. It has its own nominal power
 * (60 kW, against 120,5 kW and the draft's 45 kW), so a power line computed
 * with the wrong agreement shows. Not part of FIXED_SHARING_AGREEMENTS, so the
 * list baselines are unaffected; its by-id GET is served by
 * mockInForceComparisonRoutes.
 */
export const SECOND_IN_FORCE_AGREEMENT = {
  id: "11111111-2222-3333-4444-555555555555",
  plantId: FIXED_PLANT_ID,
  name: "Reparto bloque C",
  notes: null,
  status: "PUBLISHED",
  distributorFileSentOn: null,
  nominalPowerKW: 60,
  createdAt: "2025-03-01T09:00:00Z",
  createdBy: FIXED_COMMUNITY_ADMIN_USER.id,
  file: null,
};

/**
 * References to the agreements that author in-force coefficients. Both are
 * PUBLISHED: a SUPERSEDED agreement never holds an open coefficient.
 */
const IN_FORCE_AGREEMENT_REF = { id: FIXED_SHARING_AGREEMENTS[0].id, name: FIXED_SHARING_AGREEMENTS[0].name, status: "PUBLISHED" };
const SECOND_IN_FORCE_AGREEMENT_REF = { id: SECOND_IN_FORCE_AGREEMENT.id, name: SECOND_IN_FORCE_AGREEMENT.name, status: "PUBLISHED" };

/**
 * Coefficient set covering every case the detail-page baselines must exercise:
 *   - PENDING with no validFrom (row 2) and APPLIED with validFrom (rows 1,3,4,5,6)
 *   - all 5 endState values: OPEN (1,2), OPEN_ORPHAN (3), PENDING_SUCCESSION (4), DERIVED (5), CLOSED (6)
 *   - a coefficient: 0 row (row 6) — meaningful (a supply that left distribution), never hidden
 *   - fileSum = 1.00 (100%); appliedSum = 0.75 (75%, below 100% — exercises the informational card)
 *
 * Also doubles as the DRAFT defensive-fallback fixture: paired with
 * DRAFT_AGREEMENT it represents a state the backend guarantees can't occur
 * (APPLIED requires publishing first; revert-to-draft is refused once
 * anything is applied), used only to prove the frontend doesn't silently
 * drop unexpected data if that guarantee is ever violated. Don't "clean up"
 * this fixture into an all-PENDING set — see FIXED_COEFFICIENTS_ALL_PENDING
 * below for what a real DRAFT looks like.
 */
export const FIXED_COEFFICIENTS_MIXED = [
  {
    coefficientId: "coef-1",
    supply: { id: "supply-1", name: "Vivienda A", code: "ES0031300000000001AA" },
    coefficient: 0.3,
    applicationState: "APPLIED",
    validFrom: "2024-01-01T00:00:00Z",
    endState: "OPEN",
    currentCoefficient: { coefficient: 0.25, validFrom: "2023-01-01T00:00:00Z", sharingAgreement: IN_FORCE_AGREEMENT_REF },
  },
  {
    coefficientId: "coef-2",
    supply: { id: "supply-2", name: "Vivienda B", code: "ES0031300000000002BB" },
    coefficient: 0.25,
    applicationState: "PENDING",
    endState: "OPEN",
    currentCoefficient: null,
  },
  {
    coefficientId: "coef-3",
    supply: { id: "supply-3", name: "Local C", code: "ES0031300000000003CC" },
    coefficient: 0.2,
    applicationState: "APPLIED",
    validFrom: "2024-02-01T00:00:00Z",
    endState: "OPEN_ORPHAN",
    currentCoefficient: { coefficient: 0.2, validFrom: "2023-01-01T00:00:00Z", sharingAgreement: IN_FORCE_AGREEMENT_REF },
  },
  {
    coefficientId: "coef-4",
    supply: { id: "supply-4", name: "Nave D", code: "ES0031300000000004DD" },
    coefficient: 0.15,
    applicationState: "APPLIED",
    validFrom: "2023-01-01T00:00:00Z",
    endState: "PENDING_SUCCESSION",
    currentCoefficient: { coefficient: 0.15, validFrom: "2023-01-01T00:00:00Z", sharingAgreement: IN_FORCE_AGREEMENT_REF },
  },
  {
    coefficientId: "coef-5",
    supply: { id: "supply-5", name: "Trastero E", code: "ES0031300000000005EE" },
    coefficient: 0.1,
    applicationState: "APPLIED",
    validFrom: "2022-01-01T00:00:00Z",
    endState: "DERIVED",
    endDate: "2023-01-01T00:00:00Z",
    currentCoefficient: { coefficient: 0.1, validFrom: "2023-01-01T00:00:00Z", sharingAgreement: IN_FORCE_AGREEMENT_REF },
  },
  {
    coefficientId: "coef-6",
    supply: { id: "supply-6", name: "Ático F", code: "ES0031300000000006FF" },
    coefficient: 0,
    applicationState: "APPLIED",
    validFrom: "2024-03-01T00:00:00Z",
    endState: "CLOSED",
    endDate: "2024-05-01T00:00:00Z",
    currentCoefficient: { coefficient: 0, validFrom: "2023-01-01T00:00:00Z", sharingAgreement: IN_FORCE_AGREEMENT_REF },
  },
];

/**
 * What a real DRAFT looks like: the backend guarantees every coefficient is
 * PENDING/OPEN until the agreement is published, so this is the canonical
 * fixture for the DRAFT detail baseline — no state columns, no filter chips.
 */
export const FIXED_COEFFICIENTS_ALL_PENDING = [
  {
    coefficientId: "coef-1",
    supply: { id: "supply-1", name: "Vivienda A", code: "ES0031300000000001AA" },
    coefficient: 0.4,
    applicationState: "PENDING",
    endState: "OPEN",
    // Raised by this draft: 0.35 -> 0.40.
    currentCoefficient: { coefficient: 0.35, validFrom: "2023-01-01T00:00:00Z", sharingAgreement: IN_FORCE_AGREEMENT_REF },
  },
  {
    coefficientId: "coef-2",
    supply: { id: "supply-2", name: "Vivienda B", code: "ES0031300000000002BB" },
    coefficient: 0.35,
    applicationState: "PENDING",
    endState: "OPEN",
    // Lowered by this draft: 0.40 -> 0.35, so one baseline shows both signs.
    // In force from the second agreement, so the context line reads "en
    // vigor hoy" and this row's power uses that agreement's 60 kW.
    currentCoefficient: { coefficient: 0.4, validFrom: "2025-04-01T00:00:00Z", sharingAgreement: SECOND_IN_FORCE_AGREEMENT_REF },
  },
  {
    coefficientId: "coef-3",
    supply: { id: "supply-3", name: "Local C", code: "ES0031300000000003CC" },
    coefficient: 0.25,
    applicationState: "PENDING",
    endState: "OPEN",
    // Genuinely on nothing yet: the "Nuevo" badge, in the same baseline.
    currentCoefficient: null,
  },
];

export const FIXED_COEFFICIENTS_EMPTY: unknown[] = [];

function activeCoefficient(id: string, supply: { id: string; name: string; code: string }, coefficient: number, sharingAgreement: object, validFrom: string) {
  return {
    id,
    supply,
    community: { id: FIXED_COMMUNITY_ID, name: "Sol Común" },
    plant: { id: FIXED_PLANT_ID, name: "Planta Solar Norte" },
    sharingAgreement,
    coefficient,
    validFrom,
    validTo: null,
    createdAt: "2024-06-15T10:00:00Z",
  };
}

/**
 * GET /plants/{plantId}/partition-coefficients/active for the full DRAFT
 * comparison, in CUPS order as the endpoint returns it: the in-force values of
 * Vivienda A and B (matching their rows' currentCoefficient), plus Nave D and
 * Trastero E, which are in force but not in FIXED_COEFFICIENTS_ALL_PENDING and
 * so leave the distribution, one from each in-force agreement.
 */
export const FIXED_ACTIVE_COEFFICIENTS = [
  activeCoefficient("active-1", { id: "supply-1", name: "Vivienda A", code: "ES0031300000000001AA" }, 0.35, IN_FORCE_AGREEMENT_REF, "2023-01-01"),
  activeCoefficient("active-2", { id: "supply-2", name: "Vivienda B", code: "ES0031300000000002BB" }, 0.4, SECOND_IN_FORCE_AGREEMENT_REF, "2025-04-01"),
  activeCoefficient("active-4", { id: "supply-4", name: "Nave D", code: "ES0031300000000004DD" }, 0.15, IN_FORCE_AGREEMENT_REF, "2023-01-01"),
  activeCoefficient("active-5", { id: "supply-5", name: "Trastero E", code: "ES0031300000000005EE" }, 0.1, SECOND_IN_FORCE_AGREEMENT_REF, "2025-04-01"),
];

/**
 * A DRAFT set that genuinely doesn't sum to 100% (0.4 + 0.35 = 0.75), for the
 * publish-not-offered baseline — distinct from FIXED_COEFFICIENTS_ALL_PENDING,
 * which sums to exactly 1.
 */
export const FIXED_COEFFICIENTS_INCOMPLETE = [
  {
    coefficientId: "coef-1",
    supply: { id: "supply-1", name: "Vivienda A", code: "ES0031300000000001AA" },
    coefficient: 0.4,
    applicationState: "PENDING",
    endState: "OPEN",
  },
  {
    coefficientId: "coef-2",
    supply: { id: "supply-2", name: "Vivienda B", code: "ES0031300000000002BB" },
    coefficient: 0.35,
    applicationState: "PENDING",
    endState: "OPEN",
  },
];

/**
 * A supply genuinely participating in two plants, which is the whole point of
 * the multi-plant contract -- a single-plant fixture validates no grouping at
 * all. Carries a pending period (validFrom: null) too, so the client-side
 * filter that hides it from an admin is exercised rather than assumed.
 *
 * Deliberately NOT ordered newest-first here: the endpoint returns validFrom
 * ascending, and the component is what reverses it.
 */
// The supply the agreement coefficient fixtures use for "Vivienda A". Distinct
// from FIXED_SUPPLY_ID, which identifies the standalone supply-detail fixture.
export const HISTORY_SUPPLY_ID = "supply-1";

export const FIXED_SUPPLY_COEFFICIENT_HISTORY: PartitionCoefficientResponse[] = [
  {
    id: "hist-1",
    supply: { id: HISTORY_SUPPLY_ID, code: "ES0031300000000001AA", name: "Vivienda A" },
    community: { id: FIXED_COMMUNITY_ID, name: "Sol Común" },
    plant: { id: FIXED_PLANT_ID, name: "Planta Solar Norte" },
    sharingAgreement: { id: FIXED_SHARING_AGREEMENTS[2].id, name: "Reparto original 2022", status: "SUPERSEDED" },
    coefficient: 0.1,
    validFrom: "2022-03-01T00:00:00Z",
    validTo: "2023-01-01T00:00:00Z",
    createdAt: "2022-02-01T08:00:00Z",
    // Re-stamped per caller by asCoefficientCaller in routes.ts. Withheld by
    // default so a route that forgets to re-stamp hides links rather than
    // inventing an entitlement.
    capabilities: { canReadSharingAgreement: false },
  },
  {
    id: "hist-2",
    supply: { id: HISTORY_SUPPLY_ID, code: "ES0031300000000001AA", name: "Vivienda A" },
    community: { id: FIXED_COMMUNITY_ID, name: "Sol Común" },
    plant: { id: FIXED_PLANT_ID, name: "Planta Solar Norte" },
    sharingAgreement: { id: FIXED_SHARING_AGREEMENTS[0].id, name: "Reparto vecinos bloque A", status: "PUBLISHED" },
    coefficient: 0.25,
    validFrom: "2023-01-01T00:00:00Z",
    validTo: null,
    createdAt: "2024-06-15T10:00:00Z",
    // Re-stamped per caller by asCoefficientCaller in routes.ts. Withheld by
    // default so a route that forgets to re-stamp hides links rather than
    // inventing an entitlement.
    capabilities: { canReadSharingAgreement: false },
  },
  {
    id: "hist-3",
    supply: { id: HISTORY_SUPPLY_ID, code: "ES0031300000000001AA", name: "Vivienda A" },
    community: { id: FIXED_COMMUNITY_ID, name: "Sol Común" },
    plant: { id: SECOND_PLANT_ID, name: "Planta Solar Sur" },
    sharingAgreement: { id: "sa-sur", name: "Reparto Sur 2024", status: "PUBLISHED" },
    coefficient: 0.4,
    validFrom: "2024-04-01T00:00:00Z",
    validTo: null,
    createdAt: "2024-03-01T10:00:00Z",
    // Re-stamped per caller by asCoefficientCaller in routes.ts. Withheld by
    // default so a route that forgets to re-stamp hides links rather than
    // inventing an entitlement.
    capabilities: { canReadSharingAgreement: false },
  },
  {
    id: "hist-pending",
    supply: { id: HISTORY_SUPPLY_ID, code: "ES0031300000000001AA", name: "Vivienda A" },
    community: { id: FIXED_COMMUNITY_ID, name: "Sol Común" },
    plant: { id: FIXED_PLANT_ID, name: "Planta Solar Norte" },
    sharingAgreement: { id: FIXED_SHARING_AGREEMENTS[1].id, name: "Reparto ampliación bloque B", status: "DRAFT" },
    coefficient: 0.3,
    validFrom: null,
    validTo: null,
    createdAt: "2024-09-01T09:30:00Z",
    // Re-stamped per caller by asCoefficientCaller in routes.ts. Withheld by
    // default so a route that forgets to re-stamp hides links rather than
    // inventing an entitlement.
    capabilities: { canReadSharingAgreement: false },
  },
];

export const DRAFT_AGREEMENT = FIXED_SHARING_AGREEMENTS[1];
export const PUBLISHED_AGREEMENT = FIXED_SHARING_AGREEMENTS[0];
export const SUPERSEDED_AGREEMENT = FIXED_SHARING_AGREEMENTS[2];

/**
 * PUBLISHED_AGREEMENT is shared by ~20 baselines below (batch bar, dialogs,
 * editor states, ...) that have nothing to do with editing. Only the
 * dedicated "published" detail-page baseline should exercise the
 * last-edited tile, so it gets its own derived fixture instead of adding
 * updatedAt/updatedBy to the shared one, which would needlessly reshoot
 * every other PUBLISHED_AGREEMENT screenshot.
 */
export const PUBLISHED_AGREEMENT_EDITED = {
  ...PUBLISHED_AGREEMENT,
  updatedAt: "2026-08-01T09:00:00Z",
  updatedBy: FIXED_COMMUNITY_ADMIN_USER.id,
};

// ---------------------------------------------------------------------------
// Community management: members and integrations
// ---------------------------------------------------------------------------

/**
 * What a roster row carries of a user (lucoenergia/conluz#448): the account by id,
 * its personal ID, and the community's record, here with the account's values so
 * the screens show the same data as before.
 */
function recordRowOf(user: FixtureUser) {
  return {
    user: { id: user.id },
    personalId: user.personalId,
    ...ownerRecordOf(user),
  };
}

/**
 * One community's roster: an admin, an active member and a disabled one, so the
 * role labels, the status chips and the counters all have something to show.
 *
 * Every row carries its own capabilities, as the backend returns them -- the
 * members screen reads those per row rather than asking once for the community,
 * so a single shape would make every row's menu identical and prove nothing.
 *
 * The caller is FIXED_COMMUNITY_ADMIN_USER, an active admin of the community, and
 * each value is what MembershipCapabilitiesAssembler sends that caller today:
 *
 * - canUpdateRole, canDelete, canEditRecord, canInvite and canManageInvestment are
 *   decided on the community alone, so an active admin gets them on every row,
 *   their own included (lucoenergia/conluz#449, MEM-034). Whether a row is
 *   pending, invited or the last active admin is its own state, not a capability.
 * - canReadPayback is the community admin's on every row.
 * - canEnable/canDisable only on a COMMUNITY_MEMBER row: admin memberships are the
 *   platform admin's to suspend.
 * - canListSupplies needs the member to hold an active membership of a community
 *   the caller administers, or to be the caller.
 */
export const FIXED_MEMBERSHIPS: MembershipResponse[] = [
  {
    id: "membership-admin",
    communityId: FIXED_COMMUNITY_ID,
    ...recordRowOf(FIXED_COMMUNITY_ADMIN_USER),
    role: "COMMUNITY_ADMIN",
    acceptedAt: "2026-01-15T09:00:00Z",
    invitedAt: null,
    invitationExpiresAt: null,
    enabled: true,
    // The roster's only accepted, enabled admin (lucoenergia/conluz#449).
    lastActiveAdmin: true,
    accessClosed: false,
    ownsSupplies: false,
    // Their own membership. Admins manage each other, themselves included, so
    // the role change and the removal are offered; it is lastActiveAdmin that
    // stops them here, not a capability (MEM-033).
    capabilities: {
      canUpdateRole: true,
      canDelete: true,
      canManageInvestment: true,
      canReadPayback: true,
      canInvite: true,
      // Only a COMMUNITY_MEMBER membership can be suspended; any record can be
      // edited, the admin's own included.
      canEnable: false,
      canDisable: false,
      canEditRecord: true,
      // Their own supplies.
      canListSupplies: true,
    },
  },
  {
    id: "membership-member",
    communityId: FIXED_COMMUNITY_ID,
    ...recordRowOf(FIXED_MEMBER_USER),
    role: "COMMUNITY_MEMBER",
    acceptedAt: "2026-01-15T09:00:00Z",
    invitedAt: null,
    invitationExpiresAt: null,
    enabled: true,
    lastActiveAdmin: false,
    accessClosed: false,
    ownsSupplies: false,
    capabilities: {
      canUpdateRole: true,
      canDelete: true,
      canManageInvestment: true,
      canReadPayback: true,
      canInvite: true,
      canEnable: true,
      canDisable: true,
      canEditRecord: true,
      // An active member of the caller's community.
      canListSupplies: true,
    },
  },
  {
    id: "membership-disabled",
    communityId: FIXED_COMMUNITY_ID,
    ...recordRowOf(FIXED_USER_2),
    role: "COMMUNITY_MEMBER",
    acceptedAt: "2026-01-15T09:00:00Z",
    invitedAt: null,
    invitationExpiresAt: null,
    enabled: false,
    lastActiveAdmin: false,
    accessClosed: false,
    ownsSupplies: false,
    capabilities: {
      canUpdateRole: true,
      canDelete: true,
      canManageInvestment: true,
      canReadPayback: true,
      canInvite: true,
      canEnable: true,
      canDisable: true,
      canEditRecord: true,
      // Suspended, and a member of no other community: no active membership
      // the caller administers, so their supplies are not the caller's to list.
      canListSupplies: false,
    },
  },
];

/**
 * A member registered with the community but not yet accepted (#275): pending,
 * never invited by default. Capabilities as FIXED_MEMBERSHIPS explains, for a
 * member with no active membership yet.
 */
function pendingMembership(
  id: string,
  fullName: string,
  overrides: Partial<MembershipResponse> = {},
): MembershipResponse {
  return {
    id: `membership-${id}`,
    communityId: FIXED_COMMUNITY_ID,
    user: { id },
    personalId: `PENDING-${id}`,
    fullName,
    memberNumber: null,
    contactEmail: `${id}@example.com`,
    address: null,
    phoneNumber: null,
    role: "COMMUNITY_MEMBER",
    acceptedAt: null,
    invitedAt: null,
    invitationExpiresAt: null,
    enabled: true,
    lastActiveAdmin: false,
    accessClosed: false,
    ownsSupplies: false,
    capabilities: {
      canUpdateRole: true,
      canDelete: true,
      canManageInvestment: true,
      canReadPayback: true,
      canInvite: true,
      canEnable: true,
      canDisable: true,
      canEditRecord: true,
      canListSupplies: false,
    },
    ...overrides,
  };
}

/**
 * Every status and invitation state the roster tells apart, side by side
 * (#275): active and suspended members from FIXED_MEMBERSHIPS, and pending
 * ones never invited, with an active link, with an expired one, and suspended.
 * Fixed instants, so the expiry renders the same on every run.
 */
export const FIXED_ROSTER_INVITATION_STATES: MembershipResponse[] = [
  FIXED_MEMBERSHIPS[0],
  pendingMembership("pending-never", "Nadia Nueva Fernández"),
  pendingMembership("pending-linked", "Lucas Enlace Martín", {
    invitedAt: "2026-10-01T10:00:00Z",
    invitationExpiresAt: "2026-10-08T10:00:00Z",
  }),
  pendingMembership("pending-lapsed", "Elena Caducada Ruiz", { invitedAt: "2026-09-01T10:00:00Z" }),
  pendingMembership("pending-suspended", "Pablo Pausado Gil", { enabled: false }),
  FIXED_MEMBERSHIPS[2],
];

/**
 * The roster for selecting whom to invite or resend (#328): the invitation
 * states above, plus a pending member without a contact email, who is shown
 * unselectable with that reason. Nadia, Lucas and Elena can be selected; the
 * accepted, suspended and email-less rows cannot.
 */
export const FIXED_ROSTER_INVITATION_SELECTION: MembershipResponse[] = [
  ...FIXED_ROSTER_INVITATION_STATES.slice(0, 4),
  pendingMembership("pending-noemail", "Óscar Sincorreo Vidal", { contactEmail: null }),
  ...FIXED_ROSTER_INVITATION_STATES.slice(4),
];

/**
 * Members who closed their own access to the platform (#483), beside an
 * active member: one with a link they can still use, which adds the
 * "Invitación enviada" line under the longest status the roster shows.
 */
export const FIXED_ROSTER_ACCESS_CLOSED: MembershipResponse[] = [
  FIXED_MEMBERSHIPS[1],
  pendingMembership("closed-link", "Rosalía Vuelve Ortega", {
    acceptedAt: "2026-01-20T09:00:00Z",
    invitedAt: "2026-10-01T10:00:00Z",
    invitationExpiresAt: "2026-10-08T10:00:00Z",
    accessClosed: true,
  }),
  pendingMembership("closed", "Tomás Fuera Gil", {
    acceptedAt: "2026-01-20T09:00:00Z",
    invitedAt: "2026-01-10T10:00:00Z",
    accessClosed: true,
  }),
];

/**
 * A selection large enough for both groups of the send's confirmation, the
 * first invitations past the five names it lists (#328): seven never invited
 * and two invited, every one of them selectable.
 */
export const FIXED_ROSTER_INVITATION_BATCH: MembershipResponse[] = [
  pendingMembership("batch-1", "Alicia Navarro Peña"),
  pendingMembership("batch-2", "Bernat Soler Vidal"),
  pendingMembership("batch-3", "Carmen Ibáñez Torres"),
  pendingMembership("batch-4", "David Ferrer Lozano"),
  pendingMembership("batch-5", "Encarna Molina Ruiz"),
  pendingMembership("batch-6", "Francesc Roig Martí"),
  pendingMembership("batch-7", "Gloria Herrero Sanz"),
  pendingMembership("batch-8", "Hugo Castell Mora", {
    invitedAt: "2026-10-01T10:00:00Z",
    invitationExpiresAt: "2026-10-08T10:00:00Z",
  }),
  pendingMembership("batch-9", "Irene Bosch Climent", { invitedAt: "2026-09-01T10:00:00Z" }),
];

/**
 * What the send answers for FIXED_ROSTER_INVITATION_BATCH (#328): first
 * invitations and resends, and one refusal per reason, whose long lines are
 * what can wrap.
 */
export const FIXED_INVITATION_BATCH_RESULT: SendInvitationsResponse = {
  sent: 3,
  remaining: 0,
  results: [
    { user: { id: "batch-1" }, outcome: "SENT", code: null, params: {} },
    { user: { id: "batch-2" }, outcome: "SENT", code: null, params: {} },
    { user: { id: "batch-3" }, outcome: "SENT", code: null, params: {} },
    { user: { id: "batch-4" }, outcome: "REFUSED", code: "MEMBERSHIP_NOT_FOUND", params: {} },
    { user: { id: "batch-5" }, outcome: "REFUSED", code: "MEMBERSHIP_ALREADY_EXISTS", params: {} },
    { user: { id: "batch-6" }, outcome: "REFUSED", code: "MEMBERSHIP_DISABLED", params: {} },
    { user: { id: "batch-7" }, outcome: "REFUSED", code: "MEMBERSHIP_WITHOUT_CONTACT_EMAIL", params: {} },
    { user: { id: "batch-8" }, outcome: "RESENT", code: null, params: {} },
    {
      user: { id: "batch-9" },
      outcome: "REFUSED",
      code: "MEMBERSHIP_INVITATION_RESEND_LIMIT_REACHED",
      params: { retryAfterSeconds: "72001" },
    },
  ],
};

/**
 * The roster as the community's only active admin sees it (#309): their own
 * row offers the role change and the removal, and the backend reports it as the
 * last active admin -- the row whose menu shows "Eliminar" disabled, with the
 * reason. FIXED_MEMBERSHIPS[0] is that row as it stands; the capture keeps its
 * own roster so the menu it opens stays the subject.
 */
export const FIXED_ROSTER_LAST_ACTIVE_ADMIN: MembershipResponse[] = [FIXED_MEMBERSHIPS[0], FIXED_MEMBERSHIPS[1]];

/**
 * A community's admins as GET …/admins lists them (#276), one per state the
 * page tells apart: active, pending with an active link, pending with an
 * expired one, and suspended -- and one without a phone, which the table
 * shows as a dash. Fixed instants, so the expiry renders the same on every run.
 */
export const FIXED_COMMUNITY_ADMINS: CommunityAdminResponse[] = [
  {
    user: { id: "admin-active" },
    personalId: "11111111H",
    fullName: "Rosa Activa Gómez",
    contactEmail: "rosa@conluz.test",
    phoneNumber: "611 222 333",
    acceptedAt: "2026-02-01T09:00:00Z",
    enabled: true,
    invitedAt: "2026-01-25T09:00:00Z",
    invitationExpiresAt: null,
    ownsSupplies: false,
  },
  {
    user: { id: "admin-linked" },
    personalId: "22222222J",
    fullName: "Pablo Pendiente Ruiz",
    contactEmail: "pablo@conluz.test",
    phoneNumber: null,
    acceptedAt: null,
    enabled: true,
    invitedAt: "2026-10-01T10:00:00Z",
    invitationExpiresAt: "2026-10-08T10:00:00Z",
    ownsSupplies: false,
  },
  {
    user: { id: "admin-lapsed" },
    personalId: "X1234567L",
    fullName: "Laura Caducada Pérez",
    contactEmail: "laura@conluz.test",
    phoneNumber: "622 333 444",
    acceptedAt: null,
    enabled: true,
    invitedAt: "2026-09-01T10:00:00Z",
    invitationExpiresAt: null,
    ownsSupplies: false,
  },
  {
    user: { id: "admin-suspended" },
    personalId: "33333333P",
    fullName: "Sergio Suspendido Martín",
    contactEmail: "sergio@conluz.test",
    phoneNumber: "633 444 555",
    acceptedAt: "2026-03-01T09:00:00Z",
    enabled: false,
    invitedAt: "2026-02-20T09:00:00Z",
    invitationExpiresAt: null,
    ownsSupplies: false,
  },
];

/** Datadis configured and on, which is the state the integration card shows most. */
export const FIXED_DATADIS_CONFIG: GetDatadisConfigResponse = {
  username: "comunidad@conluz.test",
  passwordSet: true,
  baseUrl: "https://datadis.es",
  enabled: true,
};

/**
 * The community's contact channels, as GET /communities/{id}/contact answers
 * them: mixed types, with and without a schedule and notes (#295).
 */
export const FIXED_COMMUNITY_CONTACT: CommunityContactResponse = {
  channels: [
    { type: "PHONE", label: "Atención a socios", value: "+34 600 111 222", schedule: "Lunes a viernes, de 9:00 a 14:00", notes: null },
    { type: "EMAIL", label: "Correo de la comunidad", value: "hola@solcomun.test", schedule: null, notes: "Respondemos en un plazo de 48 horas." },
    { type: "ADDRESS", label: "Oficina", value: "Carrer de la Pau 12, 46002 València", schedule: null, notes: null },
  ],
};

/** Shelly off, so the two cards do not render the same state. */
export const FIXED_SHELLY_CONFIG: GetShellyConfigResponse = { enabled: false };

/** A plant's Huawei configuration as GET .../huawei/config answers it. */
export type HuaweiConfigFixture = GetHuaweiConfigResponse;

// `satisfies`, not a type annotation: the specs read `username` as the text
// to find, and the response type allows it to be null.
export const FIXED_HUAWEI_CONFIG = {
  username: "planta-norte@conluz.test",
  baseUrl: "https://eu5.fusionsolar.huawei.com/thirdData",
  passwordSet: true,
  enabled: true,
} satisfies HuaweiConfigFixture;

// ---------------------------------------------------------------------------
// Member home (#199): the caller's energy in the reference month and their
// payback. One fixture per state the view defines; the default is the normal
// state, priced with the estimate.
// ---------------------------------------------------------------------------

/** August 2026 in Europe/Madrid, as the backend bounds it: before FIXED_NOW, never the current month. */
const REFERENCE_AUGUST_2026 = { startDate: "2026-07-31T22:00:00Z", endDate: "2026-08-31T22:00:00Z" };

const ESTIMATED_PRICE = { eurPerKWh: 0.15 };

/** A complete month with 45 % of the assigned energy used: the middle message. */
export const MEMBER_ENERGY_METRICS: MembershipEnergyMetricsResponse = {
  period: REFERENCE_AUGUST_2026,
  coverage: { hoursWithData: 1488, expectedHours: 1488, supplyCount: 2, suppliesWithData: 2 },
  energy: {
    assignedProductionKWh: 268,
    selfConsumptionKWh: 121,
    surplusKWh: 147,
    totalConsumptionKWh: 412,
    gridImportKWh: 291,
  },
  savings: { amountEur: 18.15, tariffSource: "ESTIMATE", estimatedPrice: ESTIMATED_PRICE },
  selfConsumptionRatio: 0.4515,
  selfSufficiencyRatio: 0.2937,
  selfConsumptionRatioStatus: "AVAILABLE",
  selfConsumptionRatioBasis: { selfConsumptionKWh: 121, assignedProductionKWh: 268, excludedPlantSupplyCount: 0 },
};

/** One of the two supplies sent nothing this month. */
export const MEMBER_ENERGY_METRICS_PARTIAL: MembershipEnergyMetricsResponse = {
  ...MEMBER_ENERGY_METRICS,
  coverage: { hoursWithData: 744, expectedHours: 1488, supplyCount: 2, suppliesWithData: 1 },
};

/**
 * No month resolves: the backend's answer for a community that has never
 * shared energy, and for a member with nothing assigned yet.
 */
export const MEMBER_ENERGY_METRICS_NO_MONTH: MembershipEnergyMetricsResponse = {
  period: { startDate: null, endDate: null },
  coverage: { hoursWithData: 0, expectedHours: 0, supplyCount: 1, suppliesWithData: 0 },
  energy: { assignedProductionKWh: 0, selfConsumptionKWh: 0, surplusKWh: 0, totalConsumptionKWh: 0, gridImportKWh: 0 },
  // ESTIMATE although nothing was priced: what the label must not key on.
  savings: { amountEur: null, tariffSource: "ESTIMATE", estimatedPrice: null },
  selfConsumptionRatio: null,
  selfSufficiencyRatio: null,
  selfConsumptionRatioStatus: "NOTHING_ASSIGNED",
  selfConsumptionRatioBasis: { selfConsumptionKWh: 0, assignedProductionKWh: 0, excludedPlantSupplyCount: 0 },
};

/**
 * The latest published month of FIXED_SUPPLY (#252), as
 * GET /supplies/{id}/energy-metrics?period=LATEST_PUBLISHED_MONTH answers it:
 * August 2026, complete, the member home's figures for one supply.
 */
export const SUPPLY_ENERGY_METRICS: SupplyEnergyMetricsResponse = {
  supply: { id: FIXED_SUPPLY_ID, code: "ES0021000000000000AA", name: FIXED_SUPPLY_NAME },
  period: REFERENCE_AUGUST_2026,
  coverage: { hoursWithData: 744, expectedHours: 744 },
  energy: MEMBER_ENERGY_METRICS.energy,
  savings: MEMBER_ENERGY_METRICS.savings,
  selfConsumptionRatio: MEMBER_ENERGY_METRICS.selfConsumptionRatio,
  selfSufficiencyRatio: MEMBER_ENERGY_METRICS.selfSufficiencyRatio,
  selfConsumptionRatioStatus: "AVAILABLE",
  selfConsumptionRatioBasis: MEMBER_ENERGY_METRICS.selfConsumptionRatioBasis,
};

// The month before the reference month (#200), as the comparison requests
// it: July 2026, bounded by explicit dates, which the backend echoes back.
const PREVIOUS_JULY_2026 = { startDate: "2026-07-01T00:00:00+02:00", endDate: "2026-08-01T00:00:00+02:00" };

/**
 * A complete July below August on every compared figure: 11,70 € saved, 31 %
 * of the assigned energy used, 20 % of the consumption from the community.
 * The default, so the member home shows a comparison with a rise.
 */
export const MEMBER_ENERGY_METRICS_PREVIOUS: MembershipEnergyMetricsResponse = {
  period: PREVIOUS_JULY_2026,
  coverage: { hoursWithData: 1488, expectedHours: 1488, supplyCount: 2, suppliesWithData: 2 },
  energy: {
    assignedProductionKWh: 251,
    selfConsumptionKWh: 78,
    surplusKWh: 173,
    totalConsumptionKWh: 382,
    gridImportKWh: 304,
  },
  savings: { amountEur: 11.7, tariffSource: "ESTIMATE", estimatedPrice: ESTIMATED_PRICE },
  selfConsumptionRatio: 0.3108,
  selfSufficiencyRatio: 0.2042,
  selfConsumptionRatioStatus: "AVAILABLE",
  selfConsumptionRatioBasis: { selfConsumptionKWh: 78, assignedProductionKWh: 251, excludedPlantSupplyCount: 0 },
};

/** July with nothing recorded: not yet published, or before the member's supplies existed. */
export const MEMBER_ENERGY_METRICS_PREVIOUS_NO_DATA: MembershipEnergyMetricsResponse = {
  period: PREVIOUS_JULY_2026,
  coverage: { hoursWithData: 0, expectedHours: 1488, supplyCount: 2, suppliesWithData: 0 },
  energy: { assignedProductionKWh: 0, selfConsumptionKWh: 0, surplusKWh: 0, totalConsumptionKWh: 0, gridImportKWh: 0 },
  // An explicit period always yields an amount, 0.00 when nothing was priced.
  savings: { amountEur: 0, tariffSource: "ESTIMATE", estimatedPrice: null },
  selfConsumptionRatio: null,
  selfSufficiencyRatio: null,
  selfConsumptionRatioStatus: "NOTHING_ASSIGNED",
  selfConsumptionRatioBasis: { selfConsumptionKWh: 0, assignedProductionKWh: 0, excludedPlantSupplyCount: 0 },
};

/** A stored month of the member's two supplies (#201), both reporting unless stated. */
function storedMonth(
  date: string,
  selfConsumptionKWh: number,
  gridImportKWh: number,
  savingsEur: number,
  suppliesWithData = 2,
): MembershipMonthlyConsumptionBucketResponse {
  return {
    date,
    time: "00:00",
    gridImportKWh,
    surplusKWh: 0,
    // Self-consumption plus a surplus of 0.
    assignedProductionKWh: selfConsumptionKWh,
    selfConsumptionKWh,
    savingsEur,
    tariffSource: "ESTIMATE",
    supplyCount: 2,
    suppliesWithData,
  };
}

/** A month in which neither supply stored a record: zero energy, null savings, as the backend answers it. */
function nothingStoredMonth(date: string): MembershipMonthlyConsumptionBucketResponse {
  return {
    date,
    time: "00:00",
    gridImportKWh: 0,
    surplusKWh: 0,
    assignedProductionKWh: 0,
    selfConsumptionKWh: 0,
    savingsEur: null,
    tariffSource: null,
    supplyCount: 2,
    suppliesWithData: 0,
  };
}

/** Twelve stored, complete months, sunnier in summer; August matches the reference month. */
export const MEMBER_MONTHLY_SERIES: MembershipMonthlyConsumptionBucketResponse[] = [
  storedMonth("2025/09/01", 112, 268, 16.8),
  storedMonth("2025/10/01", 84, 301, 12.6),
  storedMonth("2025/11/01", 52, 342, 7.8),
  storedMonth("2025/12/01", 38, 371, 5.7),
  storedMonth("2026/01/01", 41, 365, 6.15),
  storedMonth("2026/02/01", 63, 322, 9.45),
  storedMonth("2026/03/01", 89, 290, 13.35),
  storedMonth("2026/04/01", 104, 262, 15.6),
  storedMonth("2026/05/01", 126, 238, 18.9),
  storedMonth("2026/06/01", 131, 251, 19.65),
  storedMonth("2026/07/01", 128, 284, 19.2),
  storedMonth("2026/08/01", 121, 291, 18.15),
];

/**
 * Every state in one series: November is a measured zero (both supplies
 * reported, all zero), December has nothing stored, and February is
 * incomplete -- one of the two supplies reported.
 */
export const MEMBER_MONTHLY_SERIES_GAP_INCOMPLETE: MembershipMonthlyConsumptionBucketResponse[] = MEMBER_MONTHLY_SERIES.map(
  (month) => {
    if (month.date === "2025/11/01") return storedMonth(month.date, 0, 0, 0);
    if (month.date === "2025/12/01") return nothingStoredMonth(month.date);
    if (month.date === "2026/02/01") return storedMonth(month.date, 31, 158, 4.65, 1);
    return month;
  },
);

/**
 * The member's days from `firstDay` on (#250), both supplies reporting every
 * day: the evolution charts' default series. Figures vary by day of the run so
 * bars differ, and are rounded to what the backend writes (3 decimals for kWh,
 * cents for euros). Dates step in UTC, where every day lasts 24 hours: this
 * counts calendar days, never instants.
 */
export function memberDailySeries(firstDay: string, days: number): MembershipDailyConsumptionBucketResponse[] {
  const [year, month, day] = firstDay.split("/").map(Number);
  const pad = (value: number) => String(value).padStart(2, "0");
  return Array.from({ length: days }, (_, index) => {
    const date = new Date(Date.UTC(year, month - 1, day + index));
    const selfConsumptionKWh = Math.round((3 + (index % 5) * 0.8) * 1000) / 1000;
    const surplusKWh = Math.round((1 + (index % 3) * 0.4) * 1000) / 1000;
    return {
      date: `${date.getUTCFullYear()}/${pad(date.getUTCMonth() + 1)}/${pad(date.getUTCDate())}`,
      time: "00:00",
      selfConsumptionKWh,
      gridImportKWh: Math.round((6 + (index % 7) * 0.5) * 1000) / 1000,
      surplusKWh,
      assignedProductionKWh: Math.round((selfConsumptionKWh + surplusKWh) * 1000) / 1000,
      savingsEur: Math.round(selfConsumptionKWh * 15) / 100,
      tariffSource: "ESTIMATE",
      supplyCount: 2,
      suppliesWithData: 2,
    };
  });
}

/**
 * The membership's 24 hours of `day` ("2026-09-01"), a day with no clock
 * change whose offset is `offset` ("+02:00"), as
 * GET /communities/{id}/memberships/{userId}/consumption/hourly returns them
 * (#378): each `startsAt` with its offset, and figures that vary from hour to
 * hour. A clock-change day has 23 or 25 hours and two offsets: not built here.
 */
export function memberHourlySeries(day: string, offset: string): MembershipHourlyConsumptionBucketResponse[] {
  const pad = (value: number) => String(value).padStart(2, "0");
  return Array.from({ length: 24 }, (_, hour) => {
    const selfConsumptionKWh = Math.round((0.1 + (hour % 6) * 0.08) * 1000) / 1000;
    const surplusKWh = Math.round((0.05 + (hour % 4) * 0.03) * 1000) / 1000;
    return {
      startsAt: `${day}T${pad(hour)}:00:00${offset}`,
      date: day.replaceAll("-", "/"),
      time: `${pad(hour)}:00`,
      selfConsumptionKWh,
      gridImportKWh: Math.round((0.3 + (hour % 5) * 0.06) * 1000) / 1000,
      surplusKWh,
      assignedProductionKWh: Math.round((selfConsumptionKWh + surplusKWh) * 1000) / 1000,
      savingsEur: Math.round(selfConsumptionKWh * 15) / 100,
      tariffSource: "ESTIMATE",
      supplyCount: 2,
      suppliesWithData: 2,
    };
  });
}

/** August 2026, the reference month: what "Último mes publicado" shows by day. */
export const MEMBER_DAILY_SERIES: MembershipDailyConsumptionBucketResponse[] = memberDailySeries("2026/08/01", 31);

// ---------------------------------------------------------------------------
// Historical analysis (#361): the period figures the page shows beside its
// series. Each is summed from the buckets it stands next to, so the totals,
// the chart and the table agree, the way the backend derives them.
// ---------------------------------------------------------------------------

type EnergyBucket = Pick<MembershipMonthlyConsumptionBucketResponse, "selfConsumptionKWh" | "gridImportKWh" | "surplusKWh" | "assignedProductionKWh" | "savingsEur">;

const round3 = (value: number) => Math.round(value * 1000) / 1000;
const round2 = (value: number) => Math.round(value * 100) / 100;
const round4 = (value: number) => Math.round(value * 10000) / 10000;

/** A membership's energy metrics over `period`, summed from its buckets; ratios as the backend defines them. */
function membershipMetricsFrom(
  buckets: EnergyBucket[],
  period: MembershipEnergyMetricsResponse["period"],
  coverage: MembershipEnergyMetricsResponse["coverage"],
): MembershipEnergyMetricsResponse {
  const sum = (pick: (bucket: EnergyBucket) => number) => buckets.reduce((total, bucket) => total + pick(bucket), 0);
  const selfConsumptionKWh = round3(sum((bucket) => bucket.selfConsumptionKWh));
  const gridImportKWh = round3(sum((bucket) => bucket.gridImportKWh));
  const surplusKWh = round3(sum((bucket) => bucket.surplusKWh));
  const assignedProductionKWh = round3(sum((bucket) => bucket.assignedProductionKWh));
  const totalConsumptionKWh = round3(selfConsumptionKWh + gridImportKWh);
  return {
    period,
    coverage,
    energy: { assignedProductionKWh, selfConsumptionKWh, surplusKWh, totalConsumptionKWh, gridImportKWh },
    savings: { amountEur: round2(sum((bucket) => bucket.savingsEur ?? 0)), tariffSource: "ESTIMATE", estimatedPrice: ESTIMATED_PRICE },
    selfConsumptionRatio: round4(selfConsumptionKWh / assignedProductionKWh),
    selfSufficiencyRatio: round4(selfConsumptionKWh / totalConsumptionKWh),
    selfConsumptionRatioStatus: "AVAILABLE",
    selfConsumptionRatioBasis: { selfConsumptionKWh, assignedProductionKWh, excludedPlantSupplyCount: 0 },
  };
}

/**
 * "Últimos 12 meses" ending August 2026, over the series with a gap and a
 * partial month: September 2025 to August 2026 in Europe/Madrid. Two supplies
 * over 8760 hours each; December stored nothing (2 x 744 h) and February only
 * one supply (672 h), so coverage is short by both.
 */
export const MEMBER_ENERGY_METRICS_LAST_12: MembershipEnergyMetricsResponse = membershipMetricsFrom(
  MEMBER_MONTHLY_SERIES_GAP_INCOMPLETE,
  { startDate: "2025-08-31T22:00:00Z", endDate: "2026-08-31T22:00:00Z" },
  { hoursWithData: 17520 - 1488 - 672, expectedHours: 17520, supplyCount: 2, suppliesWithData: 2 },
);

/** March to August 2026: what a custom range from 15 March to 20 August snaps to, by month (UI-HIS-006). */
export const MEMBER_MONTHLY_SERIES_SNAPPED: MembershipMonthlyConsumptionBucketResponse[] = MEMBER_MONTHLY_SERIES.filter(
  (month) => month.date >= "2026/03/01",
);

/** The snapped period's figures, complete: two supplies over 4415 hours each (March loses one to the clock change). */
export const MEMBER_ENERGY_METRICS_SNAPPED: MembershipEnergyMetricsResponse = membershipMetricsFrom(
  MEMBER_MONTHLY_SERIES_SNAPPED,
  { startDate: "2026-02-28T23:00:00Z", endDate: "2026-08-31T22:00:00Z" },
  { hoursWithData: 8830, expectedHours: 8830, supplyCount: 2, suppliesWithData: 2 },
);

/** A plant's own supply the member owns: the selector tags it "Punto de planta". */
export const FIXED_PLANT_OWN_SUPPLY: SupplyResponse = {
  ...FIXED_SUPPLY,
  id: "abababab-cdcd-efef-0101-232323232323",
  code: "ES0021000000000000PL",
  name: "Cubierta del polideportivo",
  addressRef: null,
  plant: { id: FIXED_PLANT_ID, name: FIXED_PLANT.name },
};

/**
 * A single supply's days from `firstDay` on, as GET /supplies/{id}/consumption/daily
 * answers them. A plant's own supply stores its surplus as 0, so all of its
 * assigned energy is self-consumption. Dates step in UTC, like memberDailySeries.
 */
export function plantSupplyDailySeries(firstDay: string, days: number, cups: string): SupplyConsumptionBucketResponse[] {
  const [year, month, day] = firstDay.split("/").map(Number);
  const pad = (value: number) => String(value).padStart(2, "0");
  return Array.from({ length: days }, (_, index) => {
    const date = new Date(Date.UTC(year, month - 1, day + index));
    const selfConsumptionKWh = round3(2 + (index % 5) * 0.6);
    return {
      cups,
      date: `${date.getUTCFullYear()}/${pad(date.getUTCMonth() + 1)}/${pad(date.getUTCDate())}`,
      time: "00:00",
      selfConsumptionKWh,
      gridImportKWh: round3(1.5 + (index % 4) * 0.25),
      surplusKWh: 0,
      assignedProductionKWh: selfConsumptionKWh,
      savingsEur: round2(selfConsumptionKWh * 0.15),
      tariffSource: "ESTIMATE",
      obtainMethod: "Real",
    };
  });
}

/** August 2026 of the plant's own supply, by day. */
export const PLANT_SUPPLY_DAILY_SERIES: SupplyConsumptionBucketResponse[] = plantSupplyDailySeries("2026/08/01", 31, FIXED_PLANT_OWN_SUPPLY.code);

/**
 * August 2026 of the plant's own supply, for the anchor and for the period
 * alike: NOT_APPLICABLE, so no ratio and a basis of zeros, as the contract
 * defines it for a plant's own supply.
 */
export const PLANT_SUPPLY_ENERGY_METRICS: SupplyEnergyMetricsResponse = (() => {
  const { energy, savings, selfSufficiencyRatio } = membershipMetricsFrom(PLANT_SUPPLY_DAILY_SERIES, REFERENCE_AUGUST_2026, {
    hoursWithData: 744,
    expectedHours: 744,
    supplyCount: 1,
    suppliesWithData: 1,
  });
  return {
    supply: { id: FIXED_PLANT_OWN_SUPPLY.id, code: FIXED_PLANT_OWN_SUPPLY.code, name: FIXED_PLANT_OWN_SUPPLY.name },
    period: REFERENCE_AUGUST_2026,
    coverage: { hoursWithData: 744, expectedHours: 744 },
    energy,
    savings,
    selfConsumptionRatio: null,
    selfSufficiencyRatio,
    selfConsumptionRatioStatus: "NOT_APPLICABLE",
    selfConsumptionRatioBasis: { selfConsumptionKWh: 0, assignedProductionKWh: 0, excludedPlantSupplyCount: 0 },
  };
})();

/**
 * August's average day: consumption every hour, peaking in the evening;
 * assigned production from 7 h to 20 h, peaking at midday, and a measured zero
 * through the night -- the records are there, the sun is not. 62 samples per
 * series and hour: two supplies over 31 days.
 */
const HOURLY_CONSUMPTION = [
  0.21, 0.18, 0.16, 0.15, 0.15, 0.17, 0.24, 0.33, 0.31, 0.27, 0.25, 0.26,
  0.3, 0.32, 0.29, 0.26, 0.28, 0.35, 0.44, 0.52, 0.55, 0.49, 0.37, 0.27,
];
const HOURLY_ASSIGNED_PRODUCTION = [
  0, 0, 0, 0, 0, 0, 0, 0.04, 0.16, 0.31, 0.44, 0.53,
  0.58, 0.57, 0.52, 0.43, 0.31, 0.18, 0.08, 0.02, 0.005, 0, 0, 0,
];

export const MEMBER_HOURLY_PROFILE: MembershipHourlyProfileResponse = {
  period: REFERENCE_AUGUST_2026,
  coverage: { hoursWithData: 1488, expectedHours: 1488, supplyCount: 2, suppliesWithData: 2 },
  buckets: HOURLY_CONSUMPTION.map((averageTotalConsumptionKWh, hour) => ({
    hour,
    averageTotalConsumptionKWh,
    totalConsumptionSampleCount: 62,
    averageAssignedProductionKWh: HOURLY_ASSIGNED_PRODUCTION[hour],
    assignedProductionSampleCount: 62,
  })),
};

/**
 * Hours without samples: 3 h has none in either series, and 6 h, 7 h and 20 h
 * have consumption but no assigned production -- each series rests on its own
 * count.
 */
export const MEMBER_HOURLY_PROFILE_GAPS: MembershipHourlyProfileResponse = {
  ...MEMBER_HOURLY_PROFILE,
  buckets: MEMBER_HOURLY_PROFILE.buckets.map((bucket) => {
    if (bucket.hour === 3) {
      return { ...bucket, averageTotalConsumptionKWh: null, totalConsumptionSampleCount: 0, averageAssignedProductionKWh: null, assignedProductionSampleCount: 0 };
    }
    if ([6, 7, 20].includes(bucket.hour)) {
      return { ...bucket, averageAssignedProductionKWh: null, assignedProductionSampleCount: 0 };
    }
    return bucket;
  }),
};

/**
 * A complete month in which no hour received any assigned energy, so the
 * best-hours lead names none (#231).
 */
export const MEMBER_HOURLY_PROFILE_NO_BEST_HOUR: MembershipHourlyProfileResponse = {
  ...MEMBER_HOURLY_PROFILE,
  buckets: MEMBER_HOURLY_PROFILE.buckets.map((bucket) => ({
    ...bucket,
    averageAssignedProductionKWh: 0,
  })),
};

/** No month resolves yet: null bounds, and the 24 hours without a sample. */
export const MEMBER_HOURLY_PROFILE_EMPTY: MembershipHourlyProfileResponse = {
  period: { startDate: null, endDate: null },
  coverage: { hoursWithData: 0, expectedHours: 0, supplyCount: 2, suppliesWithData: 0 },
  buckets: Array.from({ length: 24 }, (_, hour) => ({
    hour,
    averageTotalConsumptionKWh: null,
    totalConsumptionSampleCount: 0,
    averageAssignedProductionKWh: null,
    assignedProductionSampleCount: 0,
  })),
};

/** 42 % of a 500 € investment recovered, priced with the estimate. */
export const MEMBER_PAYBACK: MembershipPaybackResponse = {
  investmentEur: 500,
  savedEur: 212.4,
  remainingEur: 287.6,
  progressRatio: 0.4248,
  startDate: "2025-03-01",
  estimatedRemainingMonths: 19,
  tariffSource: "ESTIMATE",
  estimatedPrice: ESTIMATED_PRICE,
};

export const MEMBER_PAYBACK_NO_INVESTMENT: MembershipPaybackResponse = {
  ...MEMBER_PAYBACK,
  investmentEur: null,
  remainingEur: null,
  progressRatio: null,
  estimatedRemainingMonths: null,
};

/** 640 € saved on a 500 € investment. */
export const MEMBER_PAYBACK_RECOVERED: MembershipPaybackResponse = {
  ...MEMBER_PAYBACK,
  savedEur: 640,
  remainingEur: 0,
  progressRatio: 1.28,
  estimatedRemainingMonths: 0,
};

/** The community has never activated a partition coefficient. */
export const MEMBER_PAYBACK_NOTHING_SHARED: MembershipPaybackResponse = {
  investmentEur: 500,
  savedEur: null,
  remainingEur: null,
  progressRatio: null,
  startDate: null,
  estimatedRemainingMonths: null,
  tariffSource: "ESTIMATE",
  estimatedPrice: null,
};

// ---------------------------------------------------------------------------
// The community admin's management home (#198)
// ---------------------------------------------------------------------------

/**
 * A second plant of the community, so the management home shows plants in
 * different stages side by side. Its own id: SECOND_PLANT_ID belongs to the
 * coefficient history, which must not start resolving a plant for it.
 */
export const MANAGEMENT_SECOND_PLANT: PlantResponse = {
  ...FIXED_PLANT,
  id: "dddddddd-eeee-ffff-0000-333333333333",
  providerCode: "HWI-002",
  regulatoryCode: "ES1234567890123456AB2F",
  cil: null,
  name: "Cubierta del polideportivo",
  address: "Calle del Deporte 4",
  description: null,
  peakPowerKWp: 35,
  nominalPowerKW: 30,
};

/** The agreement in force of FIXED_PLANT, as the management home reads it. */
export const MANAGEMENT_PUBLISHED_AGREEMENT: SharingAgreementResponse = {
  id: "22222222-3333-4444-5555-666666666666",
  plantId: FIXED_PLANT_ID,
  name: "Reparto vecinos bloque A",
  notes: null,
  status: "PUBLISHED",
  distributorFileSentOn: null,
  nominalPowerKW: 120.5,
  createdAt: "2024-06-15T10:00:00Z",
  createdBy: FIXED_COMMUNITY_ADMIN_USER.id,
  updatedAt: null,
  updatedBy: null,
  file: null,
  capabilities: SHARING_AGREEMENT_CAPABILITIES,
};

/** An agreement of FIXED_PLANT that a newer one superseded: it must not be named as in force. */
export const MANAGEMENT_SUPERSEDED_AGREEMENT: SharingAgreementResponse = {
  ...MANAGEMENT_PUBLISHED_AGREEMENT,
  id: "33333333-4444-5555-6666-777777777777",
  name: "Reparto original 2022",
  status: "SUPERSEDED",
  nominalPowerKW: 80,
  createdAt: "2022-02-01T08:00:00Z",
  createdBy: null,
};

/** MANAGEMENT_SECOND_PLANT's first agreement, still a draft. */
export const MANAGEMENT_DRAFT_AGREEMENT: SharingAgreementResponse = {
  ...MANAGEMENT_PUBLISHED_AGREEMENT,
  id: "44444444-5555-6666-7777-888888888888",
  plantId: MANAGEMENT_SECOND_PLANT.id,
  name: "Reparto de la cubierta",
  status: "DRAFT",
  nominalPowerKW: 35,
  createdAt: "2026-07-01T09:00:00Z",
};

/**
 * The platform admins as GET /platform-admins lists them (#285), one per
 * treatment the page tells apart: the caller's own row (no row actions), an
 * enabled admin the caller may revoke, a disabled one, and the last enabled
 * admin the platform would not let go -- who also has no email, which the
 * table shows as an empty cell. Then two pending invitations to the role
 * (#288), listed after the admins as the backend lists them: one with a link
 * still active, and one whose link expired or was revoked.
 *
 * Every row authorizes the invitation writes, and every row but the caller's
 * own the role's revoke, as the backend serves them to a platform admin
 * (lucoenergia/conluz#452): the row's `invitation` is what tells them apart.
 */
export const FIXED_PLATFORM_ADMINS: PlatformAdminResponse[] = [
  {
    user: { id: FIXED_PLATFORM_ADMIN_USER.id },
    fullName: FIXED_PLATFORM_ADMIN_USER.fullName,
    email: FIXED_PLATFORM_ADMIN_USER.email,
    enabled: true,
    revocable: true,
    invitation: null,
    capabilities: { canRevoke: false, canResendInvitation: true, canRevokeInvitation: true },
  },
  {
    user: { id: "platform-admin-revocable" },
    fullName: "Javier Ruiz Pardo",
    email: "javier.ruiz@conluz.test",
    enabled: true,
    revocable: true,
    invitation: null,
    capabilities: { canRevoke: true, canResendInvitation: true, canRevokeInvitation: true },
  },
  {
    user: { id: "platform-admin-disabled" },
    fullName: "Elena Soto Vidal",
    email: "elena.soto@conluz.test",
    enabled: false,
    revocable: true,
    invitation: null,
    capabilities: { canRevoke: true, canResendInvitation: true, canRevokeInvitation: true },
  },
  {
    user: { id: "platform-admin-last" },
    fullName: "Tomás Herrera Gil",
    email: null,
    enabled: true,
    revocable: false,
    invitation: null,
    capabilities: { canRevoke: true, canResendInvitation: true, canRevokeInvitation: true },
  },
  {
    user: { id: "platform-admin-invited" },
    fullName: "Irene Campos Leal",
    email: "irene.campos@conluz.test",
    enabled: null,
    revocable: null,
    invitation: { invitedAt: "2026-07-01T09:00:00Z", expiresAt: "2026-07-08T09:00:00Z" },
    capabilities: { canRevoke: true, canResendInvitation: true, canRevokeInvitation: true },
  },
  {
    user: { id: "platform-admin-lapsed" },
    fullName: "Óscar Prieto Ruiz",
    email: "oscar.prieto@conluz.test",
    enabled: null,
    revocable: null,
    invitation: { invitedAt: "2026-06-01T09:00:00Z", expiresAt: null },
    capabilities: { canRevoke: true, canResendInvitation: true, canRevokeInvitation: true },
  },
];

/**
 * The confirmation code an invite answers with (#288): eight characters from
 * the backend's alphabet, fixed so the code dialog's capture is stable.
 */
export const FIXED_PLATFORM_ADMIN_CONFIRMATION_CODE = "K7Q2M9XZ";

// ---------------------------------------------------------------------------
// Community energy (#403): the community's metrics and daily series for the
// reference month, August 2026, as GET /communities/{id}/energy-metrics and
// GET /communities/{id}/energy-series/daily answer them. No figure is derived
// from another here: the page shows each as the server sends it.
// ---------------------------------------------------------------------------

/** August 2026, complete: three plants, every supply with data, every hour priced. */
export const COMMUNITY_ENERGY_METRICS: CommunityEnergyMetricsResponse = {
  period: REFERENCE_AUGUST_2026,
  energy: { productionKWh: 14582.6, selfConsumptionKWh: 8457.9, surplusKWh: 6124.7 },
  selfConsumptionRatio: 0.58,
  surplusRatio: 0.42,
  peakPowerKWp: 112.5,
  nominalPowerKW: 90,
  coverage: { supplyCount: 14, suppliesWithData: 14 },
  plants: [
    { plant: { id: "plant-pabellon", name: "Planta Pabellón" }, peakPowerKWp: 60, nominalPowerKW: 48, productionKWh: 7776.5, productionShare: 0.5333 },
    { plant: { id: "plant-escuelas", name: "Planta Escuelas" }, peakPowerKWp: 37.5, nominalPowerKW: 30, productionKWh: 4861.9, productionShare: 0.3334 },
    { plant: { id: "plant-lavadero", name: "Planta Lavadero" }, peakPowerKWp: 15, nominalPowerKW: 12, productionKWh: 1944.2, productionShare: 0.1333 },
  ],
  surplusIncome: { amountEur: 367.12, unpricedSurplusKWh: 0 },
  co2Avoided: { amountKg: 1570.4, factorYears: [2025] },
};

/** No month resolves: the community has nothing published yet. */
export const COMMUNITY_ENERGY_METRICS_NO_MONTH: CommunityEnergyMetricsResponse = {
  period: { startDate: null, endDate: null },
  energy: { productionKWh: null, selfConsumptionKWh: null, surplusKWh: null },
  selfConsumptionRatio: null,
  surplusRatio: null,
  peakPowerKWp: 112.5,
  nominalPowerKW: 90,
  coverage: { supplyCount: 14, suppliesWithData: 0 },
  plants: COMMUNITY_ENERGY_METRICS.plants.map((plant) => ({ ...plant, productionKWh: null, productionShare: null })),
  surplusIncome: { amountEur: null, unpricedSurplusKWh: null },
  co2Avoided: { amountKg: null, factorYears: null },
};

/** Twelve of the fourteen supplies have data, and part of the exported energy has no market price. */
export const COMMUNITY_ENERGY_METRICS_INCOMPLETE: CommunityEnergyMetricsResponse = {
  ...COMMUNITY_ENERGY_METRICS,
  energy: { productionKWh: 14582.6, selfConsumptionKWh: 7874.6, surplusKWh: 6708 },
  selfConsumptionRatio: 0.54,
  surplusRatio: 0.46,
  coverage: { supplyCount: 14, suppliesWithData: 12 },
  surplusIncome: { amountEur: 352.4, unpricedSurplusKWh: 1.5 },
};

/** A community whose supplies share energy but which has no plant of its own yet. */
export const COMMUNITY_ENERGY_METRICS_NO_PLANTS: CommunityEnergyMetricsResponse = {
  ...COMMUNITY_ENERGY_METRICS,
  energy: { productionKWh: null, selfConsumptionKWh: 8457.9, surplusKWh: 6124.7 },
  peakPowerKWp: 0,
  nominalPowerKW: 0,
  plants: [],
  co2Avoided: { amountKg: null, factorYears: null },
};

/** The community's days from `firstDay`, every supply reporting. Dates step in UTC, like memberDailySeries. */
export function communityDailySeries(firstDay: string, days: number): CommunityDailyEnergyBucketResponse[] {
  const [year, month, day] = firstDay.split("/").map(Number);
  const pad = (value: number) => String(value).padStart(2, "0");
  return Array.from({ length: days }, (_, index) => {
    const date = new Date(Date.UTC(year, month - 1, day + index));
    return {
      date: `${date.getUTCFullYear()}/${pad(date.getUTCMonth() + 1)}/${pad(date.getUTCDate())}`,
      time: "00:00",
      selfConsumptionKWh: Math.round((240 + (index % 5) * 18.5) * 1000) / 1000,
      surplusKWh: Math.round((170 + (index % 3) * 22.25) * 1000) / 1000,
      supplyCount: 14,
      suppliesWithData: 14,
    };
  });
}

export const COMMUNITY_DAILY_SERIES: CommunityDailyEnergyBucketResponse[] = communityDailySeries("2026/08/01", 31);

/** August 2026 with no data from the 12th to the 14th, and the 15th and 16th partial (12 of 14 supplies). */
export const COMMUNITY_DAILY_SERIES_GAPS: CommunityDailyEnergyBucketResponse[] = COMMUNITY_DAILY_SERIES.map((bucket) => {
  if (["2026/08/12", "2026/08/13", "2026/08/14"].includes(bucket.date)) {
    return { ...bucket, selfConsumptionKWh: null, surplusKWh: null, suppliesWithData: 0 };
  }
  if (["2026/08/15", "2026/08/16"].includes(bucket.date)) return { ...bucket, suppliesWithData: 12 };
  return bucket;
});

// ---------------------------------------------------------------------------
// The plant's production (#406): the distributor's, by period, and today's
// from the inverter. "Today" is FIXED_NOW's day in Madrid, 15 September 2026
// (+02:00), and FIXED_NOW is 14:00 there: where the "Ahora" mark sits.
// ---------------------------------------------------------------------------

/** The plant's latest complete production day: 13 September 2026. */
export const FIXED_PLANT_PRODUCTION_DAY: PlantEnergyMetricsResponse = {
  period: { startDate: "2026-09-13T00:00:00+02:00", endDate: "2026-09-14T00:00:00+02:00" },
  energy: { productionKWh: 312.4 },
  coverage: { hoursWithData: 24, expectedHours: 24 },
};

/** A plant the distributor has published no production day for yet. */
export const NO_PLANT_PRODUCTION_DAY: PlantEnergyMetricsResponse = {
  period: { startDate: null, endDate: null },
  energy: { productionKWh: null },
  coverage: { hoursWithData: 0, expectedHours: 0 },
};

const plantDay = (date: string, productionKWh: number | null, hoursWithData = 24): PlantDailyEnergyBucketResponse => ({
  date,
  time: "00:00",
  productionKWh,
  hoursWithData,
  expectedHours: 24,
});

/** "Últimos 7 días" against 13 September, every day complete. */
export const FIXED_PLANT_DAYS: PlantDailyEnergyBucketResponse[] = [
  plantDay("2026/09/07", 298.6),
  plantDay("2026/09/08", 315.2),
  plantDay("2026/09/09", 287.9),
  plantDay("2026/09/10", 241.3),
  plantDay("2026/09/11", 305.7),
  plantDay("2026/09/12", 322.1),
  plantDay("2026/09/13", 312.4),
];

/** The same week with two gaps, two partial days and a measured zero. */
export const FIXED_PLANT_DAYS_WITH_GAPS: PlantDailyEnergyBucketResponse[] = [
  plantDay("2026/09/07", 298.6),
  plantDay("2026/09/08", null, 0),
  plantDay("2026/09/09", null, 0),
  plantDay("2026/09/10", 131.8, 12),
  plantDay("2026/09/11", 0),
  plantDay("2026/09/12", 160.4, 14),
  plantDay("2026/09/13", 312.4),
];

const plantMonth = (date: string, productionKWh: number, hoursWithData: number, expectedHours = hoursWithData): PlantMonthlyEnergyBucketResponse => ({
  date,
  time: "00:00",
  productionKWh,
  hoursWithData,
  expectedHours,
});

/** "Año 2026" against 13 September: monthly, September ending on the 13th, and partial. */
export const FIXED_PLANT_MONTHS: PlantMonthlyEnergyBucketResponse[] = [
  plantMonth("2026/01/01", 3_120.5, 744),
  plantMonth("2026/02/01", 4_210.8, 672),
  plantMonth("2026/03/01", 6_480.2, 743),
  plantMonth("2026/04/01", 7_905.6, 720),
  plantMonth("2026/05/01", 9_310.4, 744),
  plantMonth("2026/06/01", 9_870.1, 720),
  plantMonth("2026/07/01", 10_120.7, 744),
  plantMonth("2026/08/01", 9_402.3, 744),
  plantMonth("2026/09/01", 3_588.9, 300, 312),
];

/** Metrics over a period, from the days or months it covers. */
export function plantPeriodMetrics(buckets: { productionKWh: number | null; hoursWithData: number; expectedHours: number }[]): PlantEnergyMetricsResponse {
  const measured = buckets.filter(({ productionKWh }) => productionKWh !== null);
  return {
    period: { startDate: null, endDate: null },
    energy: { productionKWh: measured.length ? Math.round(measured.reduce((sum, { productionKWh }) => sum + productionKWh!, 0) * 1000) / 1000 : null },
    coverage: {
      hoursWithData: buckets.reduce((sum, { hoursWithData }) => sum + hoursWithData, 0),
      expectedHours: buckets.reduce((sum, { expectedHours }) => sum + expectedHours, 0),
    },
  };
}

/** A point every 5 minutes from `from` to `to` ("HH:mm" on 15 September, +02:00), its power from `power`. */
function inverterPoints(from: string, to: string, power: (minute: number) => number | null): PlantInverterPowerPointResponse[] {
  const minuteOf = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
  const pad = (value: number) => String(value).padStart(2, "0");
  const points: PlantInverterPowerPointResponse[] = [];
  for (let minute = minuteOf(from); minute <= minuteOf(to); minute += 5) {
    points.push({ endsAt: `2026-09-15T${pad(Math.floor(minute / 60))}:${pad(minute % 60)}:00+02:00`, powerKW: power(minute) });
  }
  return points;
}

/** A clear-sky morning, rising from sunrise (07:30) towards solar noon (14:15). */
const morning = (minute: number) => Math.round(45 * Math.sin((Math.PI * (minute - 450)) / (1230 - 450)) * 1000) / 1000;

export const FIXED_INVERTER_TODAY: PlantInverterProductionTodayResponse = {
  status: "AVAILABLE",
  todayEnergyKWh: 162.8,
  powerCurve: inverterPoints("07:35", "13:55", morning),
  lastUpdatedAt: "2026-09-15T13:55:00+02:00",
  stale: false,
};

/** Producing, with the snapshots missing from 10:20 to 11:05. */
export const FIXED_INVERTER_TODAY_WITH_GAP: PlantInverterProductionTodayResponse = {
  ...FIXED_INVERTER_TODAY,
  powerCurve: [
    ...inverterPoints("07:35", "10:20", morning),
    { endsAt: "2026-09-15T10:50:00+02:00", powerKW: null },
    { endsAt: "2026-09-15T11:05:00+02:00", powerKW: null },
    ...inverterPoints("11:10", "13:55", morning),
  ],
};

/** Snapshots arrive, all at zero: not producing yet. */
export const FIXED_INVERTER_NOT_STARTED: PlantInverterProductionTodayResponse = {
  ...FIXED_INVERTER_TODAY,
  todayEnergyKWh: 0,
  powerCurve: inverterPoints("07:00", "13:55", () => 0),
};

/** The latest snapshot at 10:15, more than an hour before 14:00. */
export const FIXED_INVERTER_STALE: PlantInverterProductionTodayResponse = {
  ...FIXED_INVERTER_TODAY,
  todayEnergyKWh: 61.2,
  powerCurve: inverterPoints("07:35", "10:15", morning),
  lastUpdatedAt: "2026-09-15T10:15:00+02:00",
  stale: true,
};

/** The assigned curve every 5 minutes from `from` to `to` ("HH:mm" on 15 September, +02:00), its power from `power`. */
function assignedSlots(from: string, to: string, power: (minute: number) => number | null): SupplyAssignedPowerPointResponse[] {
  return inverterPoints(from, to, power);
}

/** The member's share of the clear-sky morning, at a 4.25 % coefficient. */
const share = (minute: number) => Math.round(morning(minute) * 0.0425 * 1000) / 1000;

/**
 * "Datos de hoy" (#432), producing: about 1.9 kW reaches the member at 13:55,
 * thick enough for the conduit's chevrons. FIXED_NOW is 14:00 in Madrid.
 */
export const FIXED_ENERGY_TODAY_FLOWING: SupplyProductionTodayResponse = {
  status: "AVAILABLE",
  assignedPowerCurve: assignedSlots("07:35", "13:55", share),
  assignedEnergyKWh: 6.92,
  currentAssignedPowerKW: 1.9,
  currentPlantPowerKW: 44.7,
  partitionCoefficient: 0.0425,
  lastUpdatedAt: "2026-09-15T13:55:00+02:00",
  stale: false,
};

/** AVAILABLE, but the plant produces nothing right now: the dashed conduit. */
export const FIXED_ENERGY_TODAY_IDLE: SupplyProductionTodayResponse = {
  ...FIXED_ENERGY_TODAY_FLOWING,
  assignedPowerCurve: assignedSlots("07:35", "13:55", (minute) => (minute >= 13 * 60 + 30 ? 0 : share(minute))),
  currentAssignedPowerKW: 0,
  currentPlantPowerKW: 0,
};

/** The plant sends no inverter data: the greyed plant node. */
export const FIXED_ENERGY_TODAY_NOT_AVAILABLE: SupplyProductionTodayResponse = {
  status: "NOT_AVAILABLE",
  assignedPowerCurve: null,
  assignedEnergyKWh: null,
  currentAssignedPowerKW: null,
  currentPlantPowerKW: null,
  partitionCoefficient: null,
  lastUpdatedAt: null,
  stale: null,
};

export const FIXED_INVERTER_NO_DATA_TODAY: PlantInverterProductionTodayResponse = {
  status: "NO_DATA_TODAY",
  todayEnergyKWh: null,
  powerCurve: null,
  lastUpdatedAt: null,
  stale: null,
};

// ---------------------------------------------------------------------------
// Observed sharing (#418): the plant's analysis and one agreement's slice of
// it. Two agreements of FIXED_SHARING_AGREEMENTS, the superseded one applied
// on its date and the one in force applied on other dates, with anomalies and
// a supply leaving; one supply without data, one not computable, and one in no
// agreement receiving energy. Every value is one the backend rules
// (lucoenergia/conluz docs/specs/observed-sharing.md) can produce.
// ---------------------------------------------------------------------------

const OBSERVED_SUPPLIES = {
  norte: { id: "0b5e0001-0000-0000-0000-000000000001", code: "ES0031000000000001JN0F", name: "Casa Norte" },
  sur: { id: "0b5e0001-0000-0000-0000-000000000002", code: "ES0031000000000002JN0F", name: "Casa Sur" },
  este: { id: "0b5e0001-0000-0000-0000-000000000003", code: "ES0031000000000003JN0F", name: "Casa Este" },
  oeste: { id: "0b5e0001-0000-0000-0000-000000000004", code: "ES0031000000000004JN0F", name: "Casa Oeste" },
  escuela: { id: "0b5e0001-0000-0000-0000-000000000005", code: "ES0031000000000005JN0F", name: "Escuela" },
  taller: { id: "0b5e0001-0000-0000-0000-000000000006", code: "ES0031000000000006JN0F", name: "Taller" },
  almacen: { id: "0b5e0001-0000-0000-0000-000000000007", code: "ES0031000000000007JN0F", name: "Almacén" },
} satisfies Record<string, SupplyReferenceResponse>;

const OBSERVED_ANALYSIS = {
  analysedFrom: "2023-04-01",
  analysedTo: "2026-10-31",
  computable: true,
  // The most missing hours first (#477): Casa Oeste has no record at all.
  dataGaps: [
    { supply: OBSERVED_SUPPLIES.oeste, incompleteDays: 1310, missingHours: 31440 },
    { supply: OBSERVED_SUPPLIES.sur, incompleteDays: 3, missingHours: 20 },
  ],
  notComputableReason: null,
  notComputableSupplies: [OBSERVED_SUPPLIES.taller],
  plantDataGaps: { incompleteDays: 1, missingHours: 2 },
  suppliesWithValidDays: [
    OBSERVED_SUPPLIES.norte,
    OBSERVED_SUPPLIES.sur,
    OBSERVED_SUPPLIES.este,
    OBSERVED_SUPPLIES.escuela,
    OBSERVED_SUPPLIES.almacen,
  ],
  suppliesWithoutValidDays: [OBSERVED_SUPPLIES.oeste],
} satisfies PlantSharingObservationResponse["analysis"];

const NO_COUNTS = {
  appliedSameDate: 0,
  appliedDifferentDate: 0,
  pendingApplication: 0,
  notDistinguishable: 0,
  notObserved: 0,
  noData: 0,
  notObservable: 0,
};

const ORIGINAL_OBSERVED: SharingAgreementObservationSummaryResponse = {
  sharingAgreement: { id: "00000000-1111-2222-3333-444444444444", name: "Reparto original 2022", status: "SUPERSEDED" },
  distributorFileSentOn: "2023-03-15",
  legalActivationDate: "2023-05-01",
  earliestObservedDate: { from: null, to: "2023-04-01" },
  mostFrequentObservedDate: { from: null, to: "2023-04-01" },
  coefficientStatusCounts: { ...NO_COUNTS, appliedSameDate: 4, noData: 1 },
  leavingStatusCounts: NO_COUNTS,
  leavesDistributionStatusCounts: NO_COUNTS,
  anomalies: [],
  anomalyCounts: { unknownCoefficient: 0, reverted: 0, energyOutsideAgreement: 0, noEnergyInAgreement: 0, appliedEarly: 0, appliedLate: 0, notApplied: 0 },
  // 4,2 % = 3,0 points of Casa Oeste without data + 1,2 points not registered (lucoenergia/conluz#664).
  unallocatedShare: {
    days: 700,
    unallocated: 0.042,
    registeredShareWithoutData: 0.03,
    unregisteredShare: 0.012,
    supplies: [
      { supply: OBSERVED_SUPPLIES.oeste, registeredBeta: 0.03, shareWithoutData: 0.03, deviation: 0, daysWithoutData: 700 },
    ],
    from: "2023-04-01",
    to: "2025-03-03",
  },
  recommendations: ["NONE"],
};

const IN_FORCE_ANOMALIES: SharingAgreementObservationSummaryResponse["anomalies"] = [
  {
    id: "anomaly-norte",
    supply: OBSERVED_SUPPLIES.norte,
    type: "UNKNOWN_COEFFICIENT",
    start: { from: "2025-05-01", to: "2025-05-01" },
    end: "2025-06-30",
    // Clearly off its registered 3.15 %: within ±0.1 points it would match.
    observedBeta: 0.025,
    observedValidDays: 61,
    expectedBeta: 0.0315,
    swappedWith: null,
  },
  {
    id: "anomaly-sur",
    supply: OBSERVED_SUPPLIES.sur,
    type: "REVERTED",
    start: { from: "2025-08-28", to: "2025-09-03" },
    end: null,
    observedBeta: 0.0412,
    observedValidDays: 420,
    expectedBeta: 0.0315,
    swappedWith: null,
  },
  // Casa Sur and Casa Este receive each other's coefficient for a while (#451).
  {
    id: "anomaly-sur-not-applied",
    supply: OBSERVED_SUPPLIES.sur,
    type: "NOT_APPLIED",
    start: { from: "2025-03-04", to: "2025-03-04" },
    end: "2025-04-30",
    observedBeta: 0.05,
    observedValidDays: 48,
    expectedBeta: 0.0315,
    swappedWith: OBSERVED_SUPPLIES.este,
  },
  {
    id: "anomaly-este-not-applied",
    supply: OBSERVED_SUPPLIES.este,
    type: "NOT_APPLIED",
    start: { from: "2025-03-04", to: "2025-03-04" },
    end: "2025-04-30",
    observedBeta: 0.0315,
    observedValidDays: 48,
    expectedBeta: 0.05,
    swappedWith: OBSERVED_SUPPLIES.sur,
  },
];

const IN_FORCE_OBSERVED: SharingAgreementObservationSummaryResponse = {
  sharingAgreement: { id: "eeeeeeee-ffff-0000-1111-222222222222", name: "Reparto vecinos bloque A", status: "PUBLISHED" },
  distributorFileSentOn: "2025-02-10",
  legalActivationDate: "2025-03-01",
  earliestObservedDate: { from: "2025-02-26", to: "2025-03-04" },
  mostFrequentObservedDate: { from: "2025-02-26", to: "2025-03-04" },
  coefficientStatusCounts: { ...NO_COUNTS, appliedSameDate: 1, appliedDifferentDate: 1, notDistinguishable: 1, noData: 1 },
  leavingStatusCounts: { ...NO_COUNTS, appliedDifferentDate: 1 },
  // Casa Norte, which drops to 0 % on its date (FIXED_AGREEMENT_OBSERVATION, #623).
  leavesDistributionStatusCounts: { ...NO_COUNTS, appliedSameDate: 1 },
  anomalies: IN_FORCE_ANOMALIES,
  anomalyCounts: { unknownCoefficient: 1, reverted: 1, energyOutsideAgreement: 0, noEnergyInAgreement: 0, appliedEarly: 0, appliedLate: 0, notApplied: 2 },
  // 6,7 % = 3,0 points of Casa Oeste without data, plus 0,07 points the
  // supplies received less in all (Casa Norte under ±0.05 points), plus 3,63
  // points not registered (lucoenergia/conluz#664).
  unallocatedShare: {
    days: 600,
    unallocated: 0.067,
    registeredShareWithoutData: 0.03,
    unregisteredShare: 0.0363,
    supplies: [
      { supply: OBSERVED_SUPPLIES.oeste, registeredBeta: 0.03, shareWithoutData: 0.03, deviation: 0, daysWithoutData: 600 },
      { supply: OBSERVED_SUPPLIES.sur, registeredBeta: 0.0315, shareWithoutData: 0, deviation: -0.004, daysWithoutData: 0 },
      { supply: OBSERVED_SUPPLIES.este, registeredBeta: 0.05, shareWithoutData: 0, deviation: 0.003, daysWithoutData: 0 },
      { supply: OBSERVED_SUPPLIES.norte, registeredBeta: 0, shareWithoutData: 0, deviation: 0.0003, daysWithoutData: 0 },
    ],
    from: "2025-03-04",
    to: "2026-10-31",
  },
  recommendations: ["SET_DATES", "REVIEW_ANOMALIES"],
};

export const FIXED_PLANT_OBSERVATION: PlantSharingObservationResponse = {
  analysis: OBSERVED_ANALYSIS,
  consecutiveDays: 3,
  sharingAgreements: [ORIGINAL_OBSERVED, IN_FORCE_OBSERVED],
  unattributedAnomalies: [
    // A supply with no coefficient in any agreement: a supply holding one would
    // have an unknown coefficient, attributed to the agreement applied to it.
    {
      id: "anomaly-almacen",
      supply: OBSERVED_SUPPLIES.almacen,
      type: "ENERGY_OUTSIDE_AGREEMENT",
      start: { from: "2024-01-01", to: "2024-01-01" },
      end: "2024-01-31",
      observedBeta: 0.02,
      observedValidDays: 31,
      // Attributed to no agreement: nothing was expected.
      expectedBeta: null,
      swappedWith: null,
    },
  ],
};

/** The plant supply has no data: nothing can be observed. */
export const FIXED_PLANT_OBSERVATION_NOT_COMPUTABLE: PlantSharingObservationResponse = {
  analysis: {
    ...OBSERVED_ANALYSIS,
    analysedFrom: null,
    analysedTo: null,
    computable: false,
    dataGaps: [],
    notComputableReason: "PLANT_SUPPLY_WITHOUT_DATA",
    notComputableSupplies: [],
    plantDataGaps: null,
    suppliesWithValidDays: [],
    suppliesWithoutValidDays: [],
  },
  consecutiveDays: 3,
  sharingAgreements: [
    { ...ORIGINAL_OBSERVED, recommendations: [], unallocatedShare: null },
    { ...IN_FORCE_OBSERVED, recommendations: [], unallocatedShare: null, anomalies: [] },
  ],
  unattributedAnomalies: [],
};

/** The agreement in force, row by row: one of each status the page treats apart. */
export const FIXED_AGREEMENT_OBSERVATION: SharingAgreementObservationResponse = {
  analysis: OBSERVED_ANALYSIS,
  consecutiveDays: 3,
  summary: IN_FORCE_OBSERVED,
  coefficients: [
    // Drops to 0 % after holding a share in the original agreement: it leaves
    // the distribution, and is listed among the leaving rows too (#621).
    {
      coefficientId: "observed-norte",
      leavesDistribution: true,
      supply: OBSERVED_SUPPLIES.norte,
      coefficient: 0,
      storedValidFrom: "2025-03-01",
      storedValidTo: null,
      observedDate: { from: "2025-03-01", to: "2025-03-01" },
      proposedDate: null,
      observedBeta: 0.0001,
      observedValidDays: 540,
      windowDays: 590,
      windowFrom: "2025-03-01",
      windowTo: "2026-10-31",
      status: "APPLIED_SAME_DATE",
    },
    {
      coefficientId: "observed-sur",
      leavesDistribution: false,
      supply: OBSERVED_SUPPLIES.sur,
      coefficient: 0.0315,
      // Outside the observed range: a stored start within it is the same date.
      storedValidFrom: "2025-03-15",
      storedValidTo: null,
      observedDate: { from: "2025-02-26", to: "2025-03-04" },
      proposedDate: null,
      observedBeta: 0.0412,
      observedValidDays: 540,
      windowDays: 600,
      windowFrom: "2025-03-04",
      windowTo: "2026-10-31",
      status: "APPLIED_DIFFERENT_DATE",
    },
    {
      coefficientId: "observed-este",
      leavesDistribution: false,
      supply: OBSERVED_SUPPLIES.este,
      coefficient: 0.05,
      storedValidFrom: "2025-03-01",
      storedValidTo: null,
      observedDate: null,
      proposedDate: { from: "2025-02-26", to: "2025-03-04" },
      observedBeta: 0.05,
      observedValidDays: 540,
      windowDays: 600,
      windowFrom: "2025-03-04",
      windowTo: "2026-10-31",
      status: "NOT_DISTINGUISHABLE",
    },
    {
      coefficientId: "observed-oeste",
      leavesDistribution: false,
      supply: OBSERVED_SUPPLIES.oeste,
      coefficient: 0.03,
      storedValidFrom: "2025-03-01",
      storedValidTo: "2026-01-01",
      observedDate: null,
      proposedDate: null,
      observedBeta: null,
      observedValidDays: 0,
      windowDays: 600,
      windowFrom: "2025-03-04",
      windowTo: "2026-10-31",
      status: "NO_DATA",
    },
  ],
  leavingRows: [
    {
      supply: OBSERVED_SUPPLIES.escuela,
      previousCoefficientId: "observed-escuela-previous",
      previousSharingAgreement: { id: "00000000-1111-2222-3333-444444444444", name: "Reparto original 2022", status: "SUPERSEDED" },
      previousCoefficient: 0.04,
      storedValidTo: "2025-03-01",
      observedLeavingDate: { from: "2025-04-01", to: "2025-04-01" },
      proposedDate: null,
      observedBeta: 0,
      observedValidDays: 540,
      windowDays: 560,
      windowFrom: "2025-04-01",
      windowTo: "2026-10-31",
      status: "APPLIED_DIFFERENT_DATE",
    },
  ],
};

// ---------------------------------------------------------------------------
// Setting an agreement's application dates (#419). The agreement in force,
// sent to the distributor on 10/02/2025, with one coefficient of each kind the
// prefill treats apart, and the supplies observed sharing saw leave with it.
// ---------------------------------------------------------------------------

export const APPLICATION_DATES_AGREEMENT: SharingAgreementResponse = {
  ...(PUBLISHED_AGREEMENT as SharingAgreementResponse),
  distributorFileSentOn: "2025-02-10",
};

const APPLICATION_DATES_PREVIOUS = { id: "00000000-1111-2222-3333-444444444444", name: "Reparto original 2022", status: "PUBLISHED" } as const;

const pendingCoefficient = (
  coefficientId: string,
  supply: SupplyReferenceResponse,
  coefficient: number,
): SharingAgreementPartitionCoefficientResponse => ({
  coefficientId,
  supply,
  coefficient,
  applicationState: "PENDING",
  validFrom: null,
  validTo: null,
  endState: "OPEN",
  endDate: null,
  currentCoefficient: null,
});

export const APPLICATION_DATES_COEFFICIENTS: SharingAgreementPartitionCoefficientResponse[] = [
  // Drops to 0 %: the dry run flags it as leaving the distribution (#621).
  pendingCoefficient("dates-norte", OBSERVED_SUPPLIES.norte, 0),
  pendingCoefficient("dates-sur", OBSERVED_SUPPLIES.sur, 0.0315),
  pendingCoefficient("dates-este", OBSERVED_SUPPLIES.este, 0.05),
  pendingCoefficient("dates-oeste", OBSERVED_SUPPLIES.oeste, 0.03),
  {
    ...pendingCoefficient("dates-taller", OBSERVED_SUPPLIES.taller, 0.02),
    applicationState: "APPLIED",
    // Madrid midnight of 15/03/2025.
    validFrom: "2025-03-14T23:00:00Z",
  },
];

const observedCoefficient = (
  coefficient: SharingAgreementPartitionCoefficientResponse,
  fields: Partial<SharingAgreementObservationResponse["coefficients"][number]>,
): SharingAgreementObservationResponse["coefficients"][number] => ({
  coefficientId: coefficient.coefficientId,
  supply: coefficient.supply,
  coefficient: coefficient.coefficient,
  leavesDistribution: false,
  storedValidFrom: null,
  storedValidTo: null,
  observedDate: null,
  proposedDate: null,
  observedBeta: coefficient.coefficient,
  observedValidDays: 540,
  windowDays: 600,
  windowFrom: "2025-03-04",
  windowTo: "2026-10-31",
  status: "PENDING_APPLICATION",
  ...fields,
});

const [DATES_NORTE, DATES_SUR, DATES_ESTE, DATES_OESTE, DATES_TALLER] = APPLICATION_DATES_COEFFICIENTS;

/**
 * Observed exactly (Norte), in a range (Sur), not distinguishable with an
 * exact proposed date (Este), without data (Oeste), and already dated but
 * observed on another day (Taller); one supply leaving on an exact day and one
 * on an open date.
 */
export const APPLICATION_DATES_OBSERVATION: SharingAgreementObservationResponse = {
  ...FIXED_AGREEMENT_OBSERVATION,
  coefficients: [
    observedCoefficient(DATES_NORTE, { observedDate: { from: "2025-03-01", to: "2025-03-01" } }),
    observedCoefficient(DATES_SUR, { observedDate: { from: "2025-02-26", to: "2025-03-04" } }),
    observedCoefficient(DATES_ESTE, { proposedDate: { from: "2025-03-01", to: "2025-03-01" }, status: "NOT_DISTINGUISHABLE" }),
    observedCoefficient(DATES_OESTE, { observedBeta: null, observedValidDays: 0, status: "NO_DATA" }),
    observedCoefficient(DATES_TALLER, {
      storedValidFrom: "2025-03-15",
      observedDate: { from: "2025-03-01", to: "2025-03-01" },
      status: "APPLIED_DIFFERENT_DATE",
    }),
  ],
  leavingRows: [
    { ...FIXED_AGREEMENT_OBSERVATION.leavingRows[0], previousSharingAgreement: APPLICATION_DATES_PREVIOUS },
    {
      ...FIXED_AGREEMENT_OBSERVATION.leavingRows[0],
      supply: OBSERVED_SUPPLIES.almacen,
      previousCoefficientId: "observed-almacen-previous",
      previousSharingAgreement: APPLICATION_DATES_PREVIOUS,
      observedLeavingDate: { from: null, to: "2025-03-01" },
    },
  ],
};

/**
 * The dry run of the observed dates: Norte and Este from 01/03/2025, Este
 * before the file was sent; Norte's previous coefficient shortened, and Norte
 * leaving the distribution at 0 %; Escuela
 * closed as listed and Almacén by default; the previous agreement superseded;
 * and the community start moved back.
 */
export const APPLICATION_DATES_PREVIEW: CoefficientDatesEffectsResponse = {
  coefficients: [
    {
      coefficient: { id: DATES_NORTE.coefficientId },
      supply: DATES_NORTE.supply,
      leavesDistribution: true,
      validFromBefore: null,
      validFromAfter: "2025-02-28T23:00:00Z",
      validToBefore: null,
      validToAfter: null,
    },
    {
      coefficient: { id: DATES_ESTE.coefficientId },
      supply: DATES_ESTE.supply,
      leavesDistribution: false,
      validFromBefore: null,
      validFromAfter: "2025-01-31T23:00:00Z",
      validToBefore: null,
      validToAfter: null,
    },
  ],
  neighbours: [
    {
      coefficient: { id: "previous-norte" },
      sharingAgreement: { ...APPLICATION_DATES_PREVIOUS, status: "SUPERSEDED" },
      supply: DATES_NORTE.supply,
      validToBefore: null,
      validToAfter: "2025-02-28T23:00:00Z",
    },
  ],
  leavingClosures: [
    {
      coefficient: { id: "observed-escuela-previous" },
      sharingAgreement: { ...APPLICATION_DATES_PREVIOUS, status: "SUPERSEDED" },
      supply: OBSERVED_SUPPLIES.escuela,
      source: "REQUEST",
      validToBefore: null,
      validToAfter: "2025-03-31T22:00:00Z",
    },
    {
      coefficient: { id: "observed-almacen-previous" },
      sharingAgreement: { ...APPLICATION_DATES_PREVIOUS, status: "SUPERSEDED" },
      supply: OBSERVED_SUPPLIES.almacen,
      source: "DEFAULT",
      validToBefore: null,
      validToAfter: "2025-01-31T23:00:00Z",
    },
  ],
  agreementStatuses: [
    {
      sharingAgreement: { ...APPLICATION_DATES_PREVIOUS, status: "SUPERSEDED" },
      statusBefore: "PUBLISHED",
      statusAfter: "SUPERSEDED",
    },
  ],
  communityStart: { before: "2025-03-14T23:00:00Z", after: "2025-01-31T23:00:00Z" },
};

// ---------------------------------------------------------------------------
// The surplus claim of the plant for October 2026 (#455): every day of the
// month, its hours with Madrid's offset as the contract writes them, the 25th
// the day the clocks go back. A fixed curve, no randomness: three estimated
// days with unrecorded hours, and one hour on the 22nd above the plant's
// 100 kW nominal power. Every warning but "no applied coefficients" raised.
// ---------------------------------------------------------------------------

const pad2 = (value: number) => String(value).padStart(2, "0");

/** The hour starts of a day of October 2026 on Madrid's clock: summer time until the 25th's 03:00. */
function octoberHourStarts(day: number): string[] {
  const date = `2026-10-${pad2(day)}`;
  if (day < 25) return Array.from({ length: 24 }, (_, hour) => `${date}T${pad2(hour)}:00:00+02:00`);
  if (day > 25) return Array.from({ length: 24 }, (_, hour) => `${date}T${pad2(hour)}:00:00+01:00`);
  return [
    `${date}T00:00:00+02:00`,
    `${date}T01:00:00+02:00`,
    `${date}T02:00:00+02:00`,
    ...Array.from({ length: 22 }, (_, index) => `${date}T${pad2(index + 2)}:00:00+01:00`),
  ];
}

const ESTIMATED_OCTOBER_DAYS = [7, 8, 19];
const ABOVE_NOMINAL_STARTS = "2026-10-22T12:00:00+02:00";

function octoberClaimDay(day: number): PlantSurplusClaimDayResponse {
  const estimated = ESTIMATED_OCTOBER_DAYS.includes(day);
  const weight = 0.6 + ((day * 7) % 10) / 25;
  const hours = octoberHourStarts(day).map((startsAt) => {
    // The clock hour, so the 25th's repeated 02:00 produces as the other.
    const clockHour = Number(startsAt.slice(11, 13));
    if (startsAt === ABOVE_NOMINAL_STARTS) return { startsAt, surplusKWh: 118.4 };
    if (estimated && (clockHour === 10 || clockHour === 11)) return { startsAt, surplusKWh: null };
    const light = (clockHour + 0.5 - 8) / 10;
    const surplusKWh = light > 0 && light < 1 ? Math.round(Math.sin(Math.PI * light) * 46 * weight * 100) / 100 : 0;
    return { startsAt, surplusKWh };
  });
  const measured = hours.filter((hour): hour is { startsAt: string; surplusKWh: number } => hour.surplusKWh !== null);
  const surplusKWh = Math.round(measured.reduce((sum, hour) => sum + hour.surplusKWh, 0) * 1000) / 1000;
  const peakHour = measured.reduce<(typeof measured)[number] | null>(
    (peak, hour) => (hour.surplusKWh > 0 && (!peak || hour.surplusKWh > peak.surplusKWh) ? hour : peak),
    null,
  );
  return {
    date: `2026-10-${pad2(day)}`,
    hours,
    peakHour,
    state: estimated ? "ESTIMATED" : "REAL",
    surplusKWh,
  };
}

const OCTOBER_CLAIM_DAYS = Array.from({ length: 31 }, (_, index) => octoberClaimDay(index + 1));

export const FIXED_SURPLUS_CLAIM: PlantSurplusClaimResponse = {
  availableMonths: { firstMonth: "2025-03", latestPublishedMonth: "2026-10" },
  cil: "ES0031405000000001AB1F001",
  days: OCTOBER_CLAIM_DAYS,
  month: "2026-10",
  plant: { id: FIXED_PLANT_ID, name: "Planta Solar Norte" },
  summary: {
    estimatedDays: ESTIMATED_OCTOBER_DAYS.length,
    realDays: OCTOBER_CLAIM_DAYS.length - ESTIMATED_OCTOBER_DAYS.length,
    suppliesInScope: 27,
    suppliesWithData: 24,
    surplusIncome: { amountEur: 412.37, unpricedSurplusKWh: 0 },
    surplusKWh: Math.round(OCTOBER_CLAIM_DAYS.reduce((sum, day) => sum + (day.surplusKWh ?? 0), 0) * 1000) / 1000,
  },
  warnings: {
    suppliesWithoutData: [
      { supply: { id: "s-amparo", code: "ES0031406912345678JN0F", name: "Casa de Amparo" }, coefficient: 0.042 },
      { supply: { id: "s-toni", code: "ES0031406987654321QW1F", name: "Taller de Toni" }, coefficient: 0.0315 },
      { supply: { id: "s-lucia", code: "ES0031406955512340KL0F", name: "Ático de Lucía" }, coefficient: 0.028 },
    ],
    suppliesWithGaps: [
      { supply: { id: "s-vicent", code: "ES0031406900011122AB0F", name: "Bajo B · Vicent Ribes" }, days: ["2026-10-07", "2026-10-08"] },
      { supply: { id: "s-climent", code: "ES0031406933344455CD0F", name: "Panadería Climent" }, days: ["2026-10-19"] },
    ],
    uncoveredShare: {
      largestShare: 0.08,
      days: Array.from({ length: 12 }, (_, index) => `2026-10-${pad2(index + 1)}`),
    },
    plantSupplyShare: 0.05,
    noAppliedCoefficients: false,
    hoursAboveNominalPower: [{ startsAt: ABOVE_NOMINAL_STARTS, surplusKWh: 118.4 }],
  },
};
