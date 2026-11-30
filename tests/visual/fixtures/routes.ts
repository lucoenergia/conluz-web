import type { Page, Route } from "@playwright/test";
import type {
  CommunityAdminResponse,
  CommunityCapabilitiesResponse,
  CommunityDailyEnergyBucketResponse,
  CommunityEnergyMetricsResponse,
  GetDatadisConfigResponse,
  MembershipDailyConsumptionBucketResponse,
  MembershipEnergyMetricsResponse,
  MembershipHourlyProfileResponse,
  MembershipMonthlyConsumptionBucketResponse,
  MembershipPaybackResponse,
  MembershipResponse,
  PartitionCoefficientResponse,
  PlantResponse,
  PlantSharingObservationResponse,
  PlatformAdminResponse,
  PlatformCapabilitiesResponse,
  SharingAgreementObservationResponse,
  SharingAgreementResponse,
  SupplyConsumptionBucketResponse,
  SupplyDatadisConsumptionMonthResponse,
  SupplyEnergyMetricsResponse,
  SupplyProductionTodayResponse,
  SupplyResponse,
  PlantDailyEnergyBucketResponse,
  PlantEnergyMetricsResponse,
  PlantHourlyEnergyBucketResponse,
  PlantInverterProductionTodayResponse,
  PlantMonthlyEnergyBucketResponse,
  PlantSurplusClaimResponse,
} from "../../../src/api/models";
import {
  COMMUNITY_ADMIN_CAPABILITIES,
  COMMUNITY_ADMIN_SUPPLY_CAPABILITIES,
  EMPTY_PRODUCTION,
  FIXED_ADMIN_OWNED_SUPPLY,
  FIXED_COMMUNITY_ADMIN_USER,
  FIXED_COMMUNITY_ID,
  MEMBER_COMMUNITY_CAPABILITIES,
  MEMBER_DAILY_SERIES,
  MEMBER_ENERGY_METRICS,
  MEMBER_ENERGY_METRICS_PREVIOUS,
  SUPPLY_ENERGY_METRICS,
  MEMBER_HOURLY_PROFILE,
  MEMBER_MONTHLY_SERIES,
  MEMBER_PAYBACK,
  PLATFORM_VIEW_COMMUNITY_CAPABILITIES,
  COMMUNITY_ADMIN_PLANT_CAPABILITIES,
  FIXED_PLANT,
  FIXED_PLANT_ID,
  FIXED_INVERTER_TODAY,
  FIXED_PLANT_DAYS,
  FIXED_PLANT_MONTHS,
  FIXED_PLANT_PRODUCTION_DAY,
  plantPeriodMetrics,
  MEMBER_PLANT_CAPABILITIES,
  FIXED_SUPPLY,
  FIXED_SUPPLY_2,
  FIXED_SUPPLY_OTHER_COMMUNITY,
  FIXED_MEMBERSHIPS,
  FIXED_COMMUNITY_ADMINS,
  FIXED_PLATFORM_ADMINS,
  FIXED_PLATFORM_ADMIN_CONFIRMATION_CODE,
  FIXED_DATADIS_CONFIG,
  FIXED_COMMUNITY_CONTACT,
  FIXED_HUAWEI_CONFIG,
  FIXED_SHELLY_CONFIG,
  type HuaweiConfigFixture,
  FIXED_SUPPLY_ID,
  FIXED_USER_2,
  MANAGED_USER_CAPABILITIES,
  UNMANAGEABLE_USER_CAPABILITIES,
  OWNER_SUPPLY_CAPABILITIES,
  PAGED_PLANTS,
  PAGED_SUPPLIES,
  PAGED_USERS,
  SECOND_IN_FORCE_AGREEMENT,
  FIXED_SHARING_AGREEMENTS,
} from "./data";

// ---------------------------------------------------------------------------
// Helper: set up all API route mocks on a given page
//
// Pass the fixture that should be returned by /api/v1/users/current.
// All other responses are fixture-independent.
// ---------------------------------------------------------------------------

type CurrentUserFixture = {
  memberships?: Record<string, string>;
  isPlatformAdmin?: boolean;
  platformCapabilities?: PlatformCapabilitiesResponse;
};

// ---------------------------------------------------------------------------
// Authorization, derived rather than restated
//
// The handlers below used to answer 200 to everybody. That made the suite
// unable to catch the defect this whole epic is about -- a screen offering
// something the backend refuses -- because the backend never refused anything
// here. The response listener in ./test.ts fails a test on an unexpected
// 403/404, and this is what produces them.
//
// The decision is DERIVED from the very capability objects these handlers are
// about to serve, never written out a second time. That matters more than it
// looks: a hand-maintained table of endpoint rules would be a second source of
// truth for authorization, free to drift from the backend with nothing to catch
// it, and a mock that contradicts the payload it hands over is worse than no
// mock at all. Granting a capability in a fixture therefore opens the call that
// capability predicts, automatically.
//
// Three rules cannot be derived, because they are about which ROWS come back
// rather than whether the call is allowed, so no capability on the wire
// expresses them. Each is marked ROW SCOPING at its handler below, naming the
// backend policy it mirrors.
//
// What a green run proves: the UI is consistent with the capabilities it is
// served. It does NOT prove the backend enforces them -- that is what the
// backend's own policy-equivalence and endpoint-coverage tests are for.
// ---------------------------------------------------------------------------

/**
 * The capability that governs each community sub-resource, as the backend's
 * CommunityAccessGuard does. These are the only paths whose governing
 * capability is not `canRead` on the object being served, so they are the only
 * ones named here.
 *
 * Keyed to the generated response type, so a capability that is renamed or
 * never existed does not compile.
 */
const COMMUNITY_SUBRESOURCE: { pattern: RegExp; capability: keyof CommunityCapabilitiesResponse }[] = [
  { pattern: /\/communities\/[^/]+\/memberships/, capability: "canManageMemberships" },
  { pattern: /\/communities\/[^/]+\/admins/, capability: "canManageAdmins" },
  { pattern: /\/communities\/[^/]+\/config/, capability: "canManage" },
  { pattern: /\/communities\/[^/]+\/supplies\/datadis/, capability: "canManage" },
  { pattern: /\/communities\/[^/]+\/supplies/, capability: "canListSupplies" },
  { pattern: /\/communities\/[^/]+\/plants/, capability: "canListPlants" },
  { pattern: /\/communities\/[^/]+\/production/, capability: "canReadProduction" },
];

/**
 * 403 unless the served capability object allows it.
 *
 * Generic over that object so the capability has to be one of ITS keys: asking
 * a supply for a community's capability, or for a name that no longer exists,
 * is a compile error rather than a silent `undefined !== true` denial.
 */
function refusal<T extends object>(capabilities: T | undefined, capability: keyof T & string): boolean {
  return capabilities !== undefined && capabilities[capability] !== true;
}

async function refuse(route: Route, capability: string) {
  return route.fulfill({
    status: 403,
    contentType: "application/json",
    // The shape the real API returns, so the client's error handling runs the
    // same path it would in production.
    body: JSON.stringify({ status: 403, message: `forbidden: ${capability}` }),
  });
}


const MEMBERSHIP_PRIVATE_DATA =
  /\/api\/v1\/communities\/([^/]+)\/memberships\/([^/]+)\/(energy-metrics|energy-metrics\/hourly-profile|consumption\/monthly|consumption\/daily|payback)$/;

/**
 * A membership's energy metrics and payback (#199), the energy metrics of the
 * month before (#200), and its monthly series and hourly profile (#201): the
 * member home's reads. The reference month is asked for by period, the month
 * before by explicit dates, so the query string tells them apart; the series
 * and the profile have paths of their own. Defaults to the normal state, with
 * a lower month before and twelve complete months; a test passes another
 * state's fixtures, and wins over the default by registering later.
 *
 * ROW SCOPING, not a gate: whose membership may be read is not on any served
 * capability. Mirrors CommunityAccessGuard.canReadMembershipPrivateData: the
 * member themself, or an admin of that community. Anyone else, platform admins
 * included, is answered 404 so the membership's existence is not disclosed.
 */
export async function mockMemberHome(
  page: Page,
  currentUser: object,
  {
    metrics = MEMBER_ENERGY_METRICS,
    previousMetrics = MEMBER_ENERGY_METRICS_PREVIOUS,
    payback = MEMBER_PAYBACK,
    monthly = MEMBER_MONTHLY_SERIES,
    daily = MEMBER_DAILY_SERIES,
    hourly = MEMBER_HOURLY_PROFILE,
  }: {
    metrics?: MembershipEnergyMetricsResponse;
    previousMetrics?: MembershipEnergyMetricsResponse;
    payback?: MembershipPaybackResponse;
    monthly?: MembershipMonthlyConsumptionBucketResponse[];
    daily?: MembershipDailyConsumptionBucketResponse[];
    hourly?: MembershipHourlyProfileResponse;
  } = {},
) {
  const caller = currentUser as CurrentUserFixture & { id?: string };
  await page.route(
    (url) => MEMBERSHIP_PRIVATE_DATA.test(url.pathname),
    (route: Route) => {
      const url = new URL(route.request().url());
      const [, communityId, userId, resource] = MEMBERSHIP_PRIVATE_DATA.exec(url.pathname)!;
      const role = caller.memberships?.[communityId];
      const mayRead = (userId === caller.id && role !== undefined) || role === "COMMUNITY_ADMIN";
      if (!mayRead) {
        return route.fulfill({
          status: 404,
          contentType: "application/json",
          body: JSON.stringify({ status: 404, message: "not found" }),
        });
      }
      const byPath: Record<string, unknown> = {
        payback,
        "consumption/monthly": monthly,
        "consumption/daily": daily,
        "energy-metrics/hourly-profile": hourly,
      };
      const body = byPath[resource] ?? (url.searchParams.has("startDate") ? previousMetrics : metrics);
      return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) });
    },
  );
}

/**
 * The membership reads of the historical analysis page (#361), for "Todos mis
 * puntos": `anchor` answers the latest-published-month request, `period` the
 * request by the selected period's explicit bounds, and the series answer the
 * granularity the period resolves to.
 *
 * Delegates to mockMemberHome, which already tells the two metrics requests
 * apart by their query string and keeps its row scoping. Call it after
 * mockAllApiRoutes, so it wins over the member home's defaults.
 */
export async function mockHistoricalMembership(
  page: Page,
  currentUser: object,
  {
    anchor,
    period,
    daily,
    monthly,
  }: {
    anchor: MembershipEnergyMetricsResponse;
    period: MembershipEnergyMetricsResponse;
    daily?: MembershipDailyConsumptionBucketResponse[];
    monthly?: MembershipMonthlyConsumptionBucketResponse[];
  },
) {
  await mockMemberHome(page, currentUser, { metrics: anchor, previousMetrics: period, daily, monthly });
}

/**
 * The fixed community's energy reads on the community energy page (#403):
 * `anchor` answers the latest-published-month request, `period` the request
 * by the selected period's explicit bounds, and `daily` the daily series.
 * Every member may read them (CEM-007). Call it after mockAllApiRoutes, so
 * these win.
 */
export async function mockCommunityEnergy(
  page: Page,
  { anchor, period, daily }: { anchor: CommunityEnergyMetricsResponse; period: CommunityEnergyMetricsResponse; daily: CommunityDailyEnergyBucketResponse[] },
) {
  const json = (body: unknown) => ({ status: 200, contentType: "application/json", body: JSON.stringify(body) });
  await page.route(
    (url) => url.pathname.endsWith(`/api/v1/communities/${FIXED_COMMUNITY_ID}/energy-metrics`),
    (route) => route.fulfill(json(new URL(route.request().url()).searchParams.has("startDate") ? period : anchor)),
  );
  await page.route(
    (url) => url.pathname.endsWith(`/api/v1/communities/${FIXED_COMMUNITY_ID}/energy-series/daily`),
    (route) => route.fulfill(json(daily)),
  );
}

/**
 * One of the caller's own supplies on the historical analysis page (#361):
 * the caller's listing, holding FIXED_SUPPLY and `supply`, and that supply's
 * energy metrics (the anchor and the period alike) and daily series.
 *
 * Dedicated routes, because suppliesHandler answers any id but
 * FIXED_SUPPLY_ID with the paged list. Call it after mockAllApiRoutes, so
 * these win.
 */
export async function mockOwnSupplyHistory(
  page: Page,
  currentUser: { id: string },
  supply: SupplyResponse,
  { metrics, daily }: { metrics: SupplyEnergyMetricsResponse; daily: SupplyConsumptionBucketResponse[] },
) {
  const json = (body: unknown) => ({ status: 200, contentType: "application/json", body: JSON.stringify(body) });
  await page.route(
    (url) => url.pathname.endsWith(`/api/v1/users/${currentUser.id}/supplies`),
    (route) => route.fulfill(json([FIXED_SUPPLY, supply])),
  );
  await page.route(
    (url) => url.pathname.endsWith(`/api/v1/supplies/${supply.id}/energy-metrics`),
    (route) => route.fulfill(json(metrics)),
  );
  await page.route(
    (url) => url.pathname.endsWith(`/api/v1/supplies/${supply.id}/consumption/daily`),
    (route) => route.fulfill(json(daily)),
  );
}

/**
 * What the fixed community answers this caller may do in it.
 *
 * The app reads what it may do from the community itself, so the fixture has
 * to answer differently for a member and for an admin of the same community
 * -- otherwise every role would see the same menu. Derived from the caller's
 * membership, the way the backend does.
 *
 * A platform admin belongs to no community, so there is no membership to read
 * and the member shape would be the wrong answer: canUpdate, canEnable,
 * canDisable and canManageAdmins are decisions a platform admin holds on every
 * community, while the operational ones -- the roster included
 * (lucoenergia/conluz#446) -- stay out of reach. Without this
 * branch the communities row menu offers them no Editar, because the fixture
 * -- not the product -- says they may not update it.
 */
export function communityCapabilitiesFor(currentUser: object) {
  const role = (currentUser as CurrentUserFixture).memberships?.[FIXED_COMMUNITY_ID];
  const isPlatformAdmin = (currentUser as CurrentUserFixture).isPlatformAdmin === true;
  return isPlatformAdmin
    ? PLATFORM_VIEW_COMMUNITY_CAPABILITIES
    : role === "COMMUNITY_ADMIN"
      ? COMMUNITY_ADMIN_CAPABILITIES
      : MEMBER_COMMUNITY_CAPABILITIES;
}

export async function mockAllApiRoutes(page: Page, currentUser: object) {
  const role = (currentUser as CurrentUserFixture).memberships?.[FIXED_COMMUNITY_ID];
  const activeCommunity = {
    id: FIXED_COMMUNITY_ID,
    name: "Sol Común",
    code: "SOL",
    enabled: true,
    capabilities: communityCapabilitiesFor(currentUser),
  };

  // Each supply carries its own answer, and the card reads it rather than the
  // community's -- so this has to vary by role too. The fixtures are untyped,
  // so a capability left out reads as false and silently hides a control.
  const supplyCapabilities =
    role === "COMMUNITY_ADMIN" ? COMMUNITY_ADMIN_SUPPLY_CAPABILITIES : OWNER_SUPPLY_CAPABILITIES;
  const asCaller = <T extends object>(supply: T) => ({ ...supply, capabilities: supplyCapabilities });
  const fixedSupply = asCaller(FIXED_SUPPLY);
  const fixedSupply2 = asCaller(FIXED_SUPPLY_2);
  const pagedSupplies = { ...PAGED_SUPPLIES, items: [fixedSupply, fixedSupply2] };

  // Supply list and supply detail.
  // NOTE: Playwright's glob ** matching is unreliable for patterns like
  // `**/api/v1/**/supplies**`.  Function predicates match reliably and avoid
  // accidentally catching the communities handler.
  const suppliesHandler = async (route: Route) => {
    const url = route.request().url();
    // /supplies/{id}/partition-coefficients (and its /active and /at siblings)
    // sit under the supply URL space, so without this guard they fall through
    // to the branches below and are answered with the supply object or the
    // paged supply list. Either shape crashes the consumer, which expects an
    // array -- and the failure surfaces as a blank section rather than as a
    // mock problem. Any supply id, not just FIXED_SUPPLY_ID: the coefficient
    // rows of an agreement carry their own ids. A test that needs real periods
    // registers mockSupplyPartitionCoefficientRoutes, which wins by being
    // registered later.
    if (url.includes("/partition-coefficients")) {
      return route.fulfill({ status: 200, contentType: "application/json", body: "[]" });
    }
    if (url.includes(`/supplies/${FIXED_SUPPLY_ID}`)) {
      if (url.includes("/production/") || url.includes("/consumption/")) {
        return route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify(EMPTY_PRODUCTION),
        });
      }
      // DELETE /supplies/{id} (#290). Derived like the read below: refused
      // whenever the supply we serve does not report canDelete.
      if (route.request().method() === "DELETE") {
        if (refusal(fixedSupply.capabilities, "canDelete")) return refuse(route, "canDelete");
        return route.fulfill({ status: 200, contentType: "application/json", body: "" });
      }
      // Derived: the object we are about to hand over says whether its own
      // read is allowed. GET /supplies/{id} answers 404 rather than 403 for a
      // caller outside the supply's community, so that is what is mirrored.
      if (refusal(fixedSupply.capabilities, "canRead")) {
        return route.fulfill({
          status: 404,
          contentType: "application/json",
          body: JSON.stringify({ status: 404, message: "not found" }),
        });
      }
      // GET /supplies/{id}/energy-metrics shares the supply's URL space and its
      // canRead (#252); without this branch it was answered with the supply.
      if (url.includes("/energy-metrics")) {
        return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(SUPPLY_ENERGY_METRICS) });
      }
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(fixedSupply),
      });
    }
    // User-scoped supplies endpoint (e.g. GET /api/v1/users/{id}/supplies)
    // returns a raw array, not a paged envelope.
    if (url.includes("/api/v1/users/")) {
      // ROW SCOPING, not a gate -- one of the three rules that cannot be derived
      // from a served capability, because it is about which rows come back.
      // Mirrors SupplyAccessPolicy.visibleSuppliesOwnedBy (conluz#326): the
      // target's supplies in the communities the caller administers, or all of
      // them when the caller is the target. Every fixture supply belongs to
      // FIXED_COMMUNITY_ID, so an admin of it sees the target's and anyone else
      // sees none -- which is what makes the member walkthrough meaningful.
      // "The target's" is literal: a supply owned by somebody else is never in
      // the answer, so an admin asking about themselves gets only their own.
      const targetId = /\/users\/([^/]+)\/supplies/.exec(url)?.[1];
      const administers = role === "COMMUNITY_ADMIN";
      const own = targetId === (currentUser as { id?: string }).id;
      const ownedByTarget = [fixedSupply, fixedSupply2].filter((supply) => supply.user?.id === targetId);
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(administers || own ? ownedByTarget : []),
      });
    }
    if (
      route.request().method() === "GET" &&
      !url.includes("/import") &&
      !url.includes("/datadis") &&
      !url.includes("/partitions")
    ) {
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(pagedSupplies),
      });
    }
    return route.continue();
  };

  await page.route(
    (url) => url.href.includes("/api/v1/") && url.href.includes("/supplies"),
    suppliesHandler,
  );

  const otherUser = {
    ...FIXED_USER_2,
    capabilities: (currentUser as CurrentUserFixture).isPlatformAdmin
      ? MANAGED_USER_CAPABILITIES
      : UNMANAGEABLE_USER_CAPABILITIES,
  };

  // User list and current user.
  await page.route(
    (url) => url.href.includes("/api/v1/users"),
    async (route: Route) => {
      const url = route.request().url();
      // User-scoped supplies (e.g. /api/v1/users/{id}/supplies) is owned by
      // suppliesHandler. Playwright matches routes in reverse registration order,
      // so this handler is consulted first for that URL; defer to suppliesHandler
      // so it returns the raw supply array instead of the paged-users envelope.
      if (url.includes("/supplies")) {
        return route.fallback();
      }
      // GET /users/current -- the caller themselves.
      if (url.match(/\/api\/v1\/users\/current$/)) {
        return route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify(currentUser),
        });
      }
      // GET /users/{uuid} -- somebody else, never the caller's own record: one's
      // own record and another's carry different capabilities.
      //
      // And it carries what THIS caller may do with it, exactly as the supply and
      // plant fixtures do. FIXED_USER_2 belongs to no community, so only a
      // platform admin is served the managed answer. One fixed answer here would
      // grant every caller the same.
      if (url.match(/\/api\/v1\/users\/[a-z0-9-]+$/)) {
        return route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify(otherUser),
        });
      }
      if (route.request().method() === "GET") {
        return route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify(PAGED_USERS),
        });
      }
      return route.continue();
    },
  );

  // Communities: the list, and a single community by id. The id form matters
  // because the permissions layer reads the active community's capabilities
  // from GET /communities/{communityId} -- served the list, it would hand an
  // array to a caller expecting one community and every capability would read
  // as denied.
  await page.route(
    (url) => url.href.includes("/api/v1/communities") && !url.href.includes("/supplies"),
    (route: Route) => {
      const path = new URL(route.request().url()).pathname;
      const byId = path.match(/\/api\/v1\/communities\/[^/]+$/);

      // Members and platform admins may read the contact channels (#295), so
      // there is no capability to refuse on.
      if (/\/api\/v1\/communities\/[^/]+\/contact$/.test(path)) {
        return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(FIXED_COMMUNITY_CONTACT) });
      }

      // Sub-resources first: the governing capability is not canRead, and the
      // community object being served carries the answer.
      const sub = COMMUNITY_SUBRESOURCE.find((rule) => rule.pattern.test(path));
      if (sub && refusal(activeCommunity.capabilities, sub.capability)) {
        return refuse(route, sub.capability);
      }
      if (byId && refusal(activeCommunity.capabilities, "canRead")) {
        return refuse(route, "canRead");
      }

      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(byId ? activeCommunity : [activeCommunity]),
      });
    },
  );

  // Registered after the communities handler so it wins for these two paths.
  await mockMemberHome(page, currentUser);

  // Plants — return empty to avoid loading spinners
  await page.route(
    (url) => url.href.includes("/api/v1/plants"),
    (route: Route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ items: [], size: 10, totalElements: 0, totalPages: 0, number: 0 }),
      }),
  );

  await page.route(
    (url) => url.href.includes("/api/v1/sharing-agreements"),
    (route: Route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify([]),
      }),
  );

  await page.route(
    (url) => url.href.includes("/api/v1/info"),
    (route: Route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ version: "1.0.0-test" }),
      }),
  );
}

// ---------------------------------------------------------------------------
// Helper: override the plants/sharing-agreements routes for a specific plant.
// Registered AFTER mockAllApiRoutes() so it takes precedence (Playwright
// matches routes in reverse registration order) — mockAllApiRoutes's broad
// communities/plants mocks would otherwise return an empty list for these
// exact URLs.
// ---------------------------------------------------------------------------

/**
 * A plant carries its own answer, and the card and the detail header read it
 * rather than the community's -- so it has to vary by role too, exactly as the
 * supply fixtures do. The fixtures are untyped, so a capability left out reads
 * as false and silently empties a screen.
 */
function asPlantCaller<T extends object>(plant: T, currentUser?: { memberships?: Record<string, string> }) {
  const role = currentUser?.memberships?.[FIXED_COMMUNITY_ID];
  return {
    ...plant,
    capabilities: role === "COMMUNITY_MEMBER" ? MEMBER_PLANT_CAPABILITIES : COMMUNITY_ADMIN_PLANT_CAPABILITIES,
  };
}

export async function mockSharingAgreementsPlantRoutes(
  page: Page,
  agreements: unknown[],
  currentUser?: { memberships?: Record<string, string> },
) {
  const plant = asPlantCaller(FIXED_PLANT, currentUser);
  await page.route(
    (url) => url.href.includes(`/api/v1/communities/${FIXED_COMMUNITY_ID}/plants`),
    (route: Route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ ...PAGED_PLANTS, items: [plant] }),
      }),
  );

  await page.route(
    (url) =>
      url.href.includes(`/api/v1/plants/${FIXED_PLANT_ID}`) &&
      !url.href.includes("sharing-agreements") &&
      !url.href.includes("/partition-coefficients"),
    (route: Route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(plant),
      }),
  );

  // Nothing in force elsewhere in the plant by default, so a DRAFT lists no
  // outgoing supplies. mockInForceComparisonRoutes overrides it.
  await page.route(
    (url) => url.href.includes(`/api/v1/plants/${FIXED_PLANT_ID}/partition-coefficients/active`),
    (route: Route) => route.fulfill({ status: 200, contentType: "application/json", body: "[]" }),
  );

  // The list, and the by-id GET of any agreement it holds or of the second
  // in-force agreement: a DRAFT reads the agreements its in-force coefficients
  // come from, for their nominal power. Sub-resources of the viewed
  // agreement are served by mockSharingAgreementDetailRoutes, registered later.
  const byId = new Map(
    [...(agreements as { id: string }[]), SECOND_IN_FORCE_AGREEMENT].map((agreement) => [agreement.id, agreement]),
  );
  await page.route(
    (url) => url.href.includes(`/api/v1/plants/${FIXED_PLANT_ID}/sharing-agreements`),
    (route: Route) => {
      const id = new URL(route.request().url()).pathname.match(/\/sharing-agreements\/([^/]+)$/)?.[1];
      if (id === undefined) {
        return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(agreements) });
      }
      const agreement = byId.get(id);
      return agreement
        ? route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(agreement) })
        : route.fulfill({ status: 404, contentType: "application/json", body: JSON.stringify({}) });
    },
  );
}

// ---------------------------------------------------------------------------
// Helper: the plant's observed sharing and its agreements' (#418). Registered
// AFTER mockSharingAgreementsPlantRoutes(), whose predicate also matches these
// URLs and would answer an agreement's observation as a 404. Refused unless the
// plant served to this caller says it may list its agreements, as the backend
// does.
// ---------------------------------------------------------------------------

export async function mockObservedSharingRoutes(
  page: Page,
  observation: PlantSharingObservationResponse,
  agreementObservations: Record<string, SharingAgreementObservationResponse>,
  currentUser?: { memberships?: Record<string, string> },
) {
  const { capabilities } = asPlantCaller(FIXED_PLANT, currentUser);
  const prefix = `/api/v1/plants/${FIXED_PLANT_ID}/sharing-agreements/`;
  await page.route(
    (url) => url.pathname.startsWith(prefix) && url.pathname.endsWith("/observation"),
    (route: Route) => {
      if (refusal(capabilities, "canListSharingAgreements")) return refuse(route, "canListSharingAgreements");
      const id = new URL(route.request().url()).pathname.slice(prefix.length).split("/")[0];
      const body = id === "observation" ? observation : agreementObservations[id];
      return body
        ? route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) })
        : route.fulfill({ status: 404, contentType: "application/json", body: JSON.stringify({}) });
    },
  );
}

// ---------------------------------------------------------------------------
// Helper: the plant's surplus claim (#455), for the month it is asked for or
// the default. Registered AFTER mockPlantDetailRoutes(), whose predicate also
// matches this URL and would answer it with the plant. Refused unless the
// plant served to this caller says it may manage it, as the backend does.
// ---------------------------------------------------------------------------

export async function mockSurplusClaimRoutes(
  page: Page,
  claim: PlantSurplusClaimResponse,
  currentUser?: { memberships?: Record<string, string> },
) {
  const { capabilities } = asPlantCaller(FIXED_PLANT, currentUser);
  await page.route(
    (url) => url.pathname === `/api/v1/plants/${FIXED_PLANT_ID}/surplus-claim`,
    (route: Route) => {
      if (refusal(capabilities, "canManage")) return refuse(route, "canManage");
      return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(claim) });
    },
  );
}

// ---------------------------------------------------------------------------
// Helper: the plant's active coefficients, which a DRAFT is compared against.
// Registered AFTER mockSharingAgreementsPlantRoutes() so it wins over that
// helper's empty default.
// ---------------------------------------------------------------------------

export async function mockInForceComparisonRoutes(page: Page, activeCoefficients: unknown[]) {
  await page.route(
    (url) => url.href.includes(`/api/v1/plants/${FIXED_PLANT_ID}/partition-coefficients/active`),
    (route: Route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(activeCoefficients) }),
  );
}

// ---------------------------------------------------------------------------
// Helper: the plant detail page's own plant. Registered AFTER mockAllApiRoutes()
// so it wins over that file's broad, deliberately-empty /plants mock.
// ---------------------------------------------------------------------------

export async function mockPlantDetailRoutes(page: Page, currentUser?: { memberships?: Record<string, string> }) {
  const plant = asPlantCaller(FIXED_PLANT, currentUser);
  await page.route(
    (url) => url.href.includes(`/api/v1/plants/${FIXED_PLANT_ID}`) && !url.href.includes("sharing-agreements"),
    (route: Route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(plant),
      }),
  );

  // The plant's agreements, which its summary and agreements section list
  // (#260): in force, in draft and superseded, so the screen has to pick.
  // Refused unless the plant served to this caller says it may list them.
  await page.route(
    (url) => url.pathname === `/api/v1/plants/${FIXED_PLANT_ID}/sharing-agreements`,
    (route: Route) =>
      refusal(plant.capabilities, "canListSharingAgreements")
        ? refuse(route, "canListSharingAgreements")
        : route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(FIXED_SHARING_AGREEMENTS) }),
  );
}

const INVERTER_NOT_AVAILABLE: PlantInverterProductionTodayResponse = {
  status: "NOT_AVAILABLE",
  todayEnergyKWh: null,
  powerCurve: null,
  lastUpdatedAt: null,
  stale: null,
};

/** Whether a served Huawei configuration is there and enabled; unset is mockHuaweiConfigRoutes' default, which is. */
const huaweiEnabled = (config: HuaweiConfigFixture | null | undefined) =>
  config === undefined ? FIXED_HUAWEI_CONFIG.enabled === true : config !== null && config.enabled === true;

/**
 * The plant's production (#406): its latest production day, its metrics and
 * series by period, and today's inverter production. Registered AFTER
 * mockPlantDetailRoutes(), whose predicate also matches these URLs. Every call
 * is refused with 403 unless the plant served to this caller says canManage,
 * as the backend does: these operations are for the community's admins.
 *
 * The period's metrics are derived from the series served for it, so the
 * total and the bars cannot disagree.
 */
export async function mockPlantProductionRoutes(
  page: Page,
  options: {
    productionDay?: PlantEnergyMetricsResponse;
    daily?: PlantDailyEnergyBucketResponse[];
    monthly?: PlantMonthlyEnergyBucketResponse[];
    hourly?: PlantHourlyEnergyBucketResponse[];
    inverter?: PlantInverterProductionTodayResponse;
    /** The Huawei configuration served, as mockHuaweiConfigRoutes takes it: null is "not configured". */
    huaweiConfig?: HuaweiConfigFixture | null;
    currentUser?: { memberships?: Record<string, string> };
  } = {},
) {
  const {
    productionDay = FIXED_PLANT_PRODUCTION_DAY,
    daily = FIXED_PLANT_DAYS,
    monthly = FIXED_PLANT_MONTHS,
    hourly = [],
    currentUser,
  } = options;
  // Today's inverter production follows the Huawei configuration served, as
  // the backend's does: NOT_AVAILABLE unless an enabled configuration exists.
  const inverter = options.inverter ?? (huaweiEnabled(options.huaweiConfig) ? FIXED_INVERTER_TODAY : INVERTER_NOT_AVAILABLE);
  const plant = asPlantCaller(FIXED_PLANT, currentUser);
  const base = `/api/v1/plants/${FIXED_PLANT_ID}`;
  const json = (route: Route, body: unknown) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) });

  await page.route(
    (url) => url.pathname === `${base}/energy-metrics` || url.pathname.startsWith(`${base}/energy-series/`) || url.pathname === `${base}/inverter-production/today`,
    (route: Route) => {
      if (refusal(plant.capabilities, "canManage")) return refuse(route, "canManage");
      const url = new URL(route.request().url());
      if (url.pathname === `${base}/inverter-production/today`) return json(route, inverter);
      if (url.pathname === `${base}/energy-series/daily`) return json(route, daily);
      if (url.pathname === `${base}/energy-series/monthly`) return json(route, monthly);
      if (url.pathname === `${base}/energy-series/hourly`) return json(route, hourly);
      if (url.searchParams.get("period") === "LATEST_PRODUCTION_DAY") return json(route, productionDay);
      const buckets = url.searchParams.get("startDate")?.startsWith("2026-01-01") ? monthly : daily;
      return json(route, {
        ...plantPeriodMetrics(buckets),
        period: { startDate: url.searchParams.get("startDate"), endDate: url.searchParams.get("endDate") },
      });
    },
  );
}

/**
 * Today's energy assigned to the member's own supply, FIXED_SUPPLY ("Datos de
 * hoy", #432). Registered AFTER mockAllApiRoutes(), whose supplies handler
 * would otherwise answer this URL with the supply itself. Derived like the
 * supply's own read: refused when the supply served does not report canRead.
 */
export async function mockSupplyEnergyToday(page: Page, production: SupplyProductionTodayResponse) {
  await page.route(
    (url) => url.pathname === `/api/v1/supplies/${FIXED_SUPPLY_ID}/energy-today`,
    (route: Route) => {
      if (refusal(FIXED_SUPPLY.capabilities, "canRead")) return refuse(route, "canRead");
      return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ production }) });
    },
  );
}

/**
 * The months of FIXED_SUPPLY's hourly Datadis curve that hold records (#457),
 * read by its download overlay. Registered AFTER mockAllApiRoutes(), whose
 * supplies handler would otherwise answer this URL as a consumption series.
 * Derived like the supply's own read: refused when the supply served does not
 * report canRead.
 */
export async function mockSupplyHourlyCurveMonths(page: Page, months: SupplyDatadisConsumptionMonthResponse[]) {
  await page.route(
    (url) => url.pathname === `/api/v1/supplies/${FIXED_SUPPLY_ID}/consumption/datadis/hourly/months`,
    (route: Route) => {
      if (refusal(FIXED_SUPPLY.capabilities, "canRead")) return refuse(route, "canRead");
      return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(months) });
    },
  );
}

/**
 * The plant's Huawei configuration and its enable/disable endpoints (#192).
 * Registered AFTER mockPlantDetailRoutes(), whose predicate also matches these
 * URLs: Playwright matches routes in reverse registration order.
 *
 * - `config: null` answers the read with 404, the "not configured" state.
 * - `enable: "incomplete"` refuses the enable with 409 HUAWEI_CONFIG_INCOMPLETE,
 *   naming the fields the served configuration lacks, as the backend does.
 *
 * Every call is refused with 403 unless the plant served to this caller says
 * canManage, so the mock cannot contradict its own payload.
 */
export async function mockHuaweiConfigRoutes(
  page: Page,
  options: {
    config?: HuaweiConfigFixture | null;
    enable?: "ok" | "incomplete";
    currentUser?: { memberships?: Record<string, string> };
  } = {},
) {
  const { config = FIXED_HUAWEI_CONFIG, enable = "ok", currentUser } = options;
  const plant = asPlantCaller(FIXED_PLANT, currentUser);
  const base = `/api/v1/plants/${FIXED_PLANT_ID}/production/huawei/config`;

  await page.route(
    (url) => url.pathname === base || url.pathname === `${base}/enable` || url.pathname === `${base}/disable`,
    (route: Route) => {
      if (refusal(plant.capabilities, "canManage")) return refuse(route, "canManage");

      const path = new URL(route.request().url()).pathname;
      const method = route.request().method();
      if (path === base && method === "GET") {
        return config
          ? route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(config) })
          : route.fulfill({
              status: 404,
              contentType: "application/json",
              body: JSON.stringify({ status: 404, errors: [{ code: "HUAWEI_CONFIG_NOT_FOUND", message: "Not found" }] }),
            });
      }
      if (path === `${base}/enable` && enable === "incomplete") {
        const missingFields = [
          !config?.username && "username",
          !config?.baseUrl && "baseUrl",
          !config?.passwordSet && "password",
        ]
          .filter(Boolean)
          .join(",");
        return route.fulfill({
          status: 409,
          contentType: "application/json",
          body: JSON.stringify({
            status: 409,
            errors: [{ code: "HUAWEI_CONFIG_INCOMPLETE", message: "Incomplete", params: { missingFields } }],
          }),
        });
      }
      return route.fulfill({ status: 200, contentType: "application/json", body: "" });
    },
  );
}

/**
 * Serves the supply coefficient history, honouring the optional plantId filter
 * exactly as the backend does -- the drawer passes it and must come back with a
 * single plant's timeline, the supply detail page omits it and gets both.
 *
 * Registered AFTER mockAllApiRoutes() so it wins: Playwright matches routes in
 * reverse registration order.
 */
export async function mockSupplyPartitionCoefficientRoutes(
  page: Page,
  periods: PartitionCoefficientResponse[],
  currentUser?: { memberships?: Record<string, string> },
) {
  // Each period says whether its own sharing agreement may be opened, and the
  // screens read that rather than a role. Stamped per caller here, the way
  // asCaller and asPlantCaller already do for supplies and plants, so the admin
  // and owner baselines differ because the backend's answer differs -- not
  // because two hand-written fixtures happen to disagree.
  //
  // Mirrors the capability's own contract: it predicts
  // GET /plants/{plantId}/sharing-agreements/{id}, which a community admin may
  // call and an owner who is not one may not.
  const canReadSharingAgreement = currentUser?.memberships?.[FIXED_COMMUNITY_ID] === "COMMUNITY_ADMIN";
  const asCoefficientCaller = (period: PartitionCoefficientResponse): PartitionCoefficientResponse => ({
    ...period,
    capabilities: { ...period.capabilities, canReadSharingAgreement },
  });

  await page.route(
    (url) => /\/api\/v1\/supplies\/[^/]+\/partition-coefficients/.test(url.href),
    (route: Route) => {
      const plantId = new URL(route.request().url()).searchParams.get("plantId");
      const visible = plantId ? periods.filter((period) => period.plant.id === plantId) : periods;
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(visible.map(asCoefficientCaller)),
      });
    },
  );
}

// ---------------------------------------------------------------------------
// Helper: override the single-agreement, partition-coefficients and file
// routes for one agreement. Registered AFTER mockSharingAgreementsPlantRoutes()
// so its more specific predicates win (Playwright matches routes in reverse
// registration order) — the broad `/plants/{id}/sharing-agreements` route
// registered there would otherwise return the plain list for these URLs too.
// ---------------------------------------------------------------------------

// `fileStatus` controls only the response to a Descargar click (GET .../file)
// — the file panel's displayed state (filename/date vs. empty-state copy)
// comes from `agreement.file` itself, read directly off the `agreement`
// fixture passed in above, never from probing this route.
export async function mockSharingAgreementDetailRoutes(
  page: Page,
  agreementId: string,
  agreement: unknown,
  coefficients: unknown[],
  fileStatus: 200 | 404 = 404,
) {
  await page.route(
    (url) =>
      url.href.includes(`/api/v1/plants/${FIXED_PLANT_ID}/sharing-agreements/${agreementId}`) &&
      !url.href.includes("/partition-coefficients") &&
      !url.href.includes("/file"),
    (route: Route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(agreement),
      }),
  );

  await page.route(
    (url) => url.href.includes(`/api/v1/plants/${FIXED_PLANT_ID}/sharing-agreements/${agreementId}/partition-coefficients`),
    (route: Route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(coefficients),
      }),
  );

  await page.route(
    (url) => url.href.includes(`/api/v1/plants/${FIXED_PLANT_ID}/sharing-agreements/${agreementId}/file`),
    (route: Route) =>
      fileStatus === 404
        ? route.fulfill({ status: 404, contentType: "application/json", body: JSON.stringify({}) })
        : route.fulfill({ status: 200, contentType: "application/octet-stream", body: "fake-file-bytes" }),
  );
}

// ---------------------------------------------------------------------------
// Helper: override the file route's POST with a 400 rejection carrying both a
// file-level and a line-level error. Registered AFTER
// mockSharingAgreementDetailRoutes() so it wins for POST while GET still
// falls through (via route.fallback()) to that helper's 404/200 GET mock.
// ---------------------------------------------------------------------------

export async function mockSharingAgreementFileUploadRejection(page: Page, plantId: string, agreementId: string) {
  await page.route(
    (url) => url.href.includes(`/api/v1/plants/${plantId}/sharing-agreements/${agreementId}/file`),
    (route: Route) => {
      if (route.request().method() !== "POST") return route.fallback();
      return route.fulfill({
        status: 400,
        contentType: "application/json",
        body: JSON.stringify({
          errors: [
            { message: "Coefficient sum invalid", code: "DISTRIBUTOR_FILE_COEFFICIENT_SUM_INVALID" },
            {
              message: "Unknown CUPS",
              code: "DISTRIBUTOR_FILE_CUPS_UNKNOWN",
              params: { line: "3", cups: "ES0031300000000099ZZ" },
            },
          ],
        }),
      });
    },
  );
}

// ---------------------------------------------------------------------------
// Helper: mock the generate-file POST as a successful binary download.
// Registered AFTER mockSharingAgreementDetailRoutes() for the same
// GET-falls-through-via-route.fallback() reason as the upload-rejection helper.
// ---------------------------------------------------------------------------

export async function mockSharingAgreementGenerateFile(page: Page, plantId: string, agreementId: string) {
  await page.route(
    (url) => url.href.includes(`/api/v1/plants/${plantId}/sharing-agreements/${agreementId}/generate-file`),
    (route: Route) =>
      route.fulfill({ status: 200, contentType: "application/octet-stream", body: "fake-generated-file-bytes" }),
  );
}

/**
 * Makes the user-scoped supplies listing answer with two communities' rows, as
 * it does for a caller who administers both.
 *
 * Registered AFTER mockAllApiRoutes so it wins. Exists for the cross-community
 * assertions: the screen must narrow this to the community in the selector,
 * because every row here is one the caller may read and none of it is a leak --
 * it is simply not all about the community on screen.
 */
export async function mockUserSuppliesAcrossCommunities(page: Page) {
  await page.route(
    (url) => /\/api\/v1\/users\/[^/]+\/supplies/.test(url.href),
    (route: Route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify([
          { ...FIXED_SUPPLY, capabilities: COMMUNITY_ADMIN_SUPPLY_CAPABILITIES },
          { ...FIXED_SUPPLY_OTHER_COMMUNITY, capabilities: COMMUNITY_ADMIN_SUPPLY_CAPABILITIES },
        ]),
      }),
  );
}

/**
 * Makes the community admin the owner of a supply in the active community, so
 * they have both home views and the switch between them (#197).
 *
 * Registered AFTER mockAllApiRoutes so it wins, and only for the admin's own
 * listing: GET /users/{userId}/supplies answers with the target's supplies.
 */
export async function mockCommunityAdminOwnsSupply(page: Page) {
  await page.route(
    (url) => url.href.includes(`/api/v1/users/${FIXED_COMMUNITY_ADMIN_USER.id}/supplies`),
    (route: Route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify([FIXED_ADMIN_OWNED_SUPPLY]),
      }),
  );
}

/**
 * A community's admins page (#276): the admins list, FIXED_COMMUNITY_ADMINS
 * unless a capture needs another.
 *
 * Registered AFTER mockAllApiRoutes so it wins, and refusing as that handler
 * does: 403 unless the community served carries canManageAdmins.
 */
export async function mockCommunityAdminsRoutes(
  page: Page,
  currentUser: object,
  { admins = FIXED_COMMUNITY_ADMINS }: { admins?: CommunityAdminResponse[] } = {},
) {
  const capabilities = communityCapabilitiesFor(currentUser);
  await page.route(
    (url) => /\/api\/v1\/communities\/[^/]+\/admins(\?|$)/.test(url.href),
    (route: Route) =>
      refusal(capabilities, "canManageAdmins")
        ? refuse(route, "canManageAdmins")
        : route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(admins) }),
  );
}

/**
 * The platform admins list (#285): 403 unless the caller's own platform
 * capabilities allow listing them, as the backend does.
 */
export async function mockPlatformAdminsRoutes(
  page: Page,
  currentUser: object,
  { admins = FIXED_PLATFORM_ADMINS }: { admins?: PlatformAdminResponse[] } = {},
) {
  const capabilities = (currentUser as CurrentUserFixture).platformCapabilities;
  await page.route(
    (url) => /\/api\/v1\/platform-admins(\?|$)/.test(url.href),
    (route: Route) =>
      refusal(capabilities ?? ({} as PlatformCapabilitiesResponse), "canListPlatformAdmins")
        ? refuse(route, "canListPlatformAdmins")
        : route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(admins) }),
  );
  // Inviting (#288), refused as the served platform capabilities refuse it.
  // The answer is a pending row with an active link and the fixed code.
  await page.route(
    (url) => /\/api\/v1\/platform-admins\/invite$/.test(url.pathname),
    (route: Route) => {
      if (refusal(capabilities ?? ({} as PlatformCapabilitiesResponse), "canInvitePlatformAdmins")) {
        return refuse(route, "canInvitePlatformAdmins");
      }
      const body = route.request().postDataJSON() as { fullName: string; email: string };
      const platformAdmin: PlatformAdminResponse = {
        user: { id: "platform-admin-new" },
        fullName: body.fullName,
        email: body.email,
        enabled: null,
        revocable: null,
        invitation: { invitedAt: "2026-07-01T09:00:00Z", expiresAt: "2026-07-08T09:00:00Z" },
        capabilities: { canRevoke: true, canResendInvitation: true, canRevokeInvitation: true },
      };
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ platformAdmin, confirmationCode: FIXED_PLATFORM_ADMIN_CONFIRMATION_CODE }),
      });
    },
  );
}

/**
 * The community-management screens: the member roster and the integration
 * configs. The roster is FIXED_MEMBERSHIPS unless a capture needs another.
 *
 * Registered AFTER mockAllApiRoutes so these win. Without them the broad
 * communities predicate answers both with a list of communities -- the wrong
 * shape, which renders as an empty roster and as cards stuck loading.
 */
export async function mockCommunityManagementRoutes(
  page: Page,
  { memberships = FIXED_MEMBERSHIPS }: { memberships?: MembershipResponse[] } = {},
) {
  await page.route(
    (url) => /\/api\/v1\/communities\/[^/]+\/memberships(\?|$)/.test(url.href),
    (route: Route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(memberships),
      }),
  );

  await page.route(
    (url) => url.href.includes("/config/datadis"),
    (route: Route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(FIXED_DATADIS_CONFIG),
      }),
  );

  await page.route(
    (url) => url.href.includes("/config/shelly"),
    (route: Route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(FIXED_SHELLY_CONFIG),
      }),
  );
}

/**
 * The community admin's management home (#198): the roster, the plants, and
 * each plant's agreements. The supply count comes from mockAllApiRoutes's
 * paged supplies (two). The roster is FIXED_MEMBERSHIPS: three memberships,
 * two of them enabled.
 *
 * Registered AFTER mockAllApiRoutes so these win: its broad communities
 * predicate would answer the roster and the plants with a list of
 * communities. Each plant is stamped with the caller's capabilities, like
 * every plant fixture. A plant with no entry in `agreementsByPlant` has none.
 */
export async function mockManagementHome(
  page: Page,
  currentUser: { memberships?: Record<string, string> },
  {
    plants,
    agreementsByPlant,
  }: { plants: PlantResponse[]; agreementsByPlant: Record<string, SharingAgreementResponse[]> },
) {
  await page.route(
    (url) => /\/api\/v1\/communities\/[^/]+\/memberships(\?|$)/.test(url.href),
    (route: Route) =>
      route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(FIXED_MEMBERSHIPS) }),
  );

  await page.route(
    (url) => url.href.includes(`/api/v1/communities/${FIXED_COMMUNITY_ID}/plants`),
    (route: Route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          ...PAGED_PLANTS,
          items: plants.map((plant) => asPlantCaller(plant, currentUser)),
          totalElements: plants.length,
        }),
      }),
  );

  const AGREEMENT_LIST = /\/api\/v1\/plants\/([^/]+)\/sharing-agreements$/;
  await page.route(
    (url) => AGREEMENT_LIST.test(url.pathname),
    (route: Route) => {
      const plantId = AGREEMENT_LIST.exec(new URL(route.request().url()).pathname)![1];
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(agreementsByPlant[plantId] ?? []),
      });
    },
  );
}

/**
 * The community's Datadis configuration and its enable/disable endpoints
 * (#256). Registered AFTER mockCommunityManagementRoutes(), whose predicate
 * also matches these URLs: Playwright matches routes in reverse registration
 * order.
 *
 * - `config: null` answers the read with 404, the "not configured" state.
 * - `enable: "incomplete"` refuses the enable with 409 DATADIS_CONFIG_INCOMPLETE,
 *   naming the fields the served configuration lacks, as the backend does.
 *
 * Every call is refused with 403 unless the community served to this caller
 * says canManage, so the mock cannot contradict its own payload.
 */
export async function mockDatadisConfigRoutes(
  page: Page,
  currentUser: object,
  options: { config?: GetDatadisConfigResponse | null; enable?: "ok" | "incomplete" } = {},
) {
  const { config = FIXED_DATADIS_CONFIG, enable = "ok" } = options;
  const capabilities = communityCapabilitiesFor(currentUser);
  const base = `/api/v1/communities/${FIXED_COMMUNITY_ID}/config/datadis`;

  await page.route(
    (url) => url.pathname === base || url.pathname === `${base}/enable` || url.pathname === `${base}/disable`,
    (route: Route) => {
      if (refusal(capabilities, "canManage")) return refuse(route, "canManage");

      const path = new URL(route.request().url()).pathname;
      const method = route.request().method();
      if (path === base && method === "GET") {
        return config
          ? route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(config) })
          : route.fulfill({
              status: 404,
              contentType: "application/json",
              body: JSON.stringify({ status: 404, errors: [{ code: "DATADIS_CONFIG_NOT_FOUND", message: "Not found" }] }),
            });
      }
      if (path === `${base}/enable` && enable === "incomplete") {
        const missingFields = [
          !config?.username && "username",
          !config?.baseUrl && "baseUrl",
          !config?.passwordSet && "password",
        ]
          .filter(Boolean)
          .join(",");
        return route.fulfill({
          status: 409,
          contentType: "application/json",
          body: JSON.stringify({
            status: 409,
            errors: [{ code: "DATADIS_CONFIG_INCOMPLETE", message: "Incomplete", params: { missingFields } }],
          }),
        });
      }
      return route.fulfill({ status: 200, contentType: "application/json", body: "" });
    },
  );
}

// ---------------------------------------------------------------------------
// Helper: the dry run and the write of an agreement's application dates
// (#419). `write` answers the set-dates POST: the effects as written, or a
// refusal with its status and RestError body.
// ---------------------------------------------------------------------------

export async function mockApplicationDatesRoutes(
  page: Page,
  agreementId: string,
  preview: unknown,
  write: { status: 200 | 409; body: unknown } = { status: 200, body: preview },
) {
  const base = `/api/v1/plants/${FIXED_PLANT_ID}/sharing-agreements/${agreementId}/partition-coefficients`;
  await page.route(
    (url) => url.pathname === `${base}/preview-dates`,
    (route: Route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(preview) }),
  );
  await page.route(
    (url) => url.pathname === `${base}/set-dates`,
    (route: Route) => route.fulfill({ status: write.status, contentType: "application/json", body: JSON.stringify(write.body) }),
  );
}
