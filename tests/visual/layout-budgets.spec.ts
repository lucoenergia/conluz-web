/**
 * Layout budgets: measured assertions, not screenshot baselines.
 *
 * Nothing in this file calls toHaveScreenshot(), so it has no PNG under
 * __screenshots__ and never needs a baseline regenerated. Each test measures
 * the one property it cares about (a header's rendered height, whether the
 * counters sit on one row, whether a label is clipped) and asserts an explicit
 * bound.
 *
 * Prefer this pattern whenever the thing under test can be measured:
 *   - An unrelated change elsewhere on the page (copy, a table column, the
 *     side menu) cannot invalidate it, so it produces no review churn.
 *   - A failure names the broken property and its value, instead of a pixel
 *     diff someone has to interpret.
 *   - The bound is exact. A screenshot's maxDiffPixelRatio can absorb a real
 *     regression that is small relative to the capture.
 *   - Agents can change and keep it green on their own; baselines need a
 *     maintainer.
 * Screenshots stay the right tool for "does this look right", which has no
 * single number to assert.
 */

import { type Locator, type Page, type Route } from "@playwright/test";
import type { CommunityResponse, PlantResponse, SupplyResponse } from "../../src/api/models";
import { theme } from "../../src/theme";
import { colors } from "../../src/theme/tokens";
import {
  test,
  expect,
  BAR_SERIES,
  communityCapabilitiesFor,
  COMMUNITY_ADMIN_SUPPLY_CAPABILITIES,
  COMMUNITY_DAILY_SERIES,
  COMMUNITY_ENERGY_METRICS,
  DASHBOARD_COMMUNITIES,
  DRAFT_AGREEMENT,
  FIXED_COEFFICIENTS_EMPTY,
  FIXED_COEFFICIENTS_MIXED,
  FIXED_COMMUNITY_ADMINS,
  FIXED_COMMUNITY_ADMIN_USER,
  FIXED_COMMUNITY_ID,
  FIXED_MEMBER_USER,
  FIXED_MEMBERSHIPS,
  FIXED_NO_COMMUNITY_USER,
  FIXED_PLANT,
  FIXED_PLANT_ID,
  FIXED_AGREEMENT_OBSERVATION,
  FIXED_PLANT_OBSERVATION,
  FIXED_PLATFORM_ADMIN_USER,
  FIXED_PLATFORM_ADMINS,
  FIXED_SHARING_AGREEMENTS,
  FIXED_SUPPLY,
  FIXED_SUPPLY_2,
  FIXED_SUPPLY_ID,
  freezeClock,
  injectAuthToken,
  MANAGEMENT_PUBLISHED_AGREEMENT,
  MEMBER_ENERGY_METRICS,
  MEMBER_HOURLY_PROFILE_GAPS,
  MEMBER_MONTHLY_SERIES_GAP_INCOMPLETE,
  mockAllApiRoutes,
  mockCommunityAdminsRoutes,
  mockPlatformAdminsRoutes,
  mockCommunityEnergy,
  mockCommunityManagementRoutes,
  mockHistoricalMembership,
  mockOwnSupplyHistory,
  mockManagementHome,
  mockMemberHome,
  mockSharingAgreementDetailRoutes,
  mockObservedSharingRoutes,
  mockPlantDetailRoutes,
  memberDailySeries,
  memberHourlySeries,
  mockSharingAgreementsPlantRoutes,
  navigateToSharingAgreementDetail,
  navigateToSharingAgreements,
  openPlantDetail,
  PAGED_PLANTS,
  PAGED_SUPPLIES,
  plantSupplyDailySeries,
  PUBLISHED_AGREEMENT,
  seedActiveCommunity,
  stabilizePage,
  SUPPLY_ENERGY_METRICS,
} from "./fixtures";

// Real scrollbars, so a vertical scrollbar takes width as it does for a desktop
// user: Playwright passes --hide-scrollbars to headless Chromium, which made the
// #220 resize loop impossible to reproduce here. File-wide because a launch
// option cannot be set per group. The mobile project emulates overlay
// scrollbars, which take no width, so the 390px budgets measure what they did.
test.use({ launchOptions: { ignoreDefaultArgs: ["--hide-scrollbars"] } });

test.describe("Visual baselines", () => {
  /**
   * AC1. The redesign exists because the old header pushed the page's content
   * off a phone's first viewport, so the budget is the acceptance criterion
   * itself rather than a stylistic preference — measured, not eyeballed.
   */
  test("AC1: the collapsed headers fit a 390px viewport", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "mobile", "The 120px budget is specified against a 390px viewport.");

    await openPlantDetail(page);

    const plantHeader = await page.getByTestId("detail-header").boundingBox();
    testInfo.annotations.push({ type: "plant header height", description: `${plantHeader?.height}px` });
    console.log(`AC1 plant header height: ${plantHeader?.height}px`);
    expect(plantHeader?.height).toBeLessThanOrEqual(120);
  });

  /**
   * The agreement header is measured too, but against a regression guard rather
   * than AC1's figure. AC1 states its 120px budget for a PLANT, and this header
   * carries two things a plant's does not: a status badge and a link to the
   * plant it belongs to. At 390px the fixture's name ("Reparto vecinos bloque
   * A") also takes two lines on its own. The bound below exists to catch the
   * header growing further, and is deliberately not dressed up as the AC.
   */
  test("the collapsed agreement header stays within its measured budget at 390px", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "mobile", "The budget is measured against a 390px viewport.");

    await injectAuthToken(page);
    await seedActiveCommunity(page, FIXED_COMMUNITY_ADMIN_USER.id);
    await mockAllApiRoutes(page, FIXED_COMMUNITY_ADMIN_USER);
    await mockSharingAgreementsPlantRoutes(page, FIXED_SHARING_AGREEMENTS);
    await mockSharingAgreementDetailRoutes(page, PUBLISHED_AGREEMENT.id, PUBLISHED_AGREEMENT, FIXED_COEFFICIENTS_MIXED, 200);

    await navigateToSharingAgreementDetail(page, PUBLISHED_AGREEMENT.name);

    const agreementHeader = await page.getByTestId("detail-header").boundingBox();
    testInfo.annotations.push({ type: "agreement header height", description: `${agreementHeader?.height}px` });
    console.log(`Agreement header height: ${agreementHeader?.height}px`);
    expect(agreementHeader?.height).toBeLessThanOrEqual(150);
  });

  // -------------------------------------------------------------------------
  // List headers
  // -------------------------------------------------------------------------

  /**
   * Every list page whose header carries counters.
   *
   * /members is absent because its header is the same counter-strip shape as
   * the lists measured below — not because it cannot be reached. It has
   * a roster fixture and a capture of its own now
   * (community-management.spec.ts), and CapabilityRoute waits for the
   * capability answer, so a cold goto lands.
   */
  /** `counters`: how many counters the page's header shows with its fixture, exactly. */
  const LIST_PAGES: { name: string; counters: number; open: (page: Page) => Promise<void> }[] = [
    {
      name: "/plants",
      counters: 1,
      open: async (page) => {
        await injectAuthToken(page);
        await seedActiveCommunity(page, FIXED_COMMUNITY_ADMIN_USER.id);
        await mockAllApiRoutes(page, FIXED_COMMUNITY_ADMIN_USER);
        await mockSharingAgreementsPlantRoutes(page, FIXED_SHARING_AGREEMENTS);
        await page.goto("/plants");
        await stabilizePage(page);
      },
    },
    {
      name: "/supply-points",
      counters: 3,
      open: async (page) => {
        await injectAuthToken(page);
        await seedActiveCommunity(page, FIXED_MEMBER_USER.id);
        await mockAllApiRoutes(page, FIXED_MEMBER_USER);
        await page.goto("/supply-points");
        await stabilizePage(page);
      },
    },
    {
      name: "/platform-admins",
      counters: 3,
      open: async (page) => {
        await injectAuthToken(page);
        await mockAllApiRoutes(page, FIXED_PLATFORM_ADMIN_USER);
        await mockPlatformAdminsRoutes(page, FIXED_PLATFORM_ADMIN_USER);
        await page.goto("/platform-admins");
        await stabilizePage(page);
      },
    },
    {
      name: "/communities",
      counters: 3,
      open: async (page) => {
        await injectAuthToken(page);
        await mockAllApiRoutes(page, FIXED_PLATFORM_ADMIN_USER);
        await page.goto("/communities");
        await stabilizePage(page);
      },
    },
    {
      name: "sharing agreements list",
      counters: 3,
      open: async (page) => {
        await injectAuthToken(page);
        await seedActiveCommunity(page, FIXED_COMMUNITY_ADMIN_USER.id);
        await mockAllApiRoutes(page, FIXED_COMMUNITY_ADMIN_USER);
        await mockSharingAgreementsPlantRoutes(page, FIXED_SHARING_AGREEMENTS);
        await navigateToSharingAgreements(page);
      },
    },
  ];

  /**
   * AC1 and AC2, measured rather than eyeballed.
   *
   * Two separate promises, and a counter strip can keep one while breaking the
   * other. "One row" alone is satisfied by three cells that each clip their
   * label to "Inac…", which is the layout doing the reader no favours; so the
   * labels are checked for actual clipping too, by asking each one whether it
   * overflows its own box.
   *
   * Heights are recorded for every page, not just the one AC2 bounds, so the
   * next person changing this header can see what it costs everywhere.
   */
  for (const listPage of LIST_PAGES) {
    test(`AC1: the ${listPage.name} header keeps its counters on one unclipped row at 390px`, async ({
      page,
    }, testInfo) => {
      test.skip(testInfo.project.name !== "mobile", "AC1 is specified against a 390px viewport.");

      await listPage.open(page);

      const header = page.getByTestId("list-header");
      await expect(header).toBeVisible();

      const box = await header.boundingBox();
      testInfo.annotations.push({
        type: "list header height",
        description: `${listPage.name}: ${box?.height}px`,
      });
      console.log(`List header height — ${listPage.name}: ${box?.height}px`);

      // The strip's captions are exactly the counter labels: the title is an
      // h1 and the subtitle is body2, so nothing else in the header is one.
      const labels = header.locator(".MuiTypography-caption");
      const labelCount = await labels.count();
      expect(labelCount, `counters on ${listPage.name}`).toBe(listPage.counters);

      const tops = await labels.evaluateAll((nodes) =>
        nodes.map((node) => Math.round(node.getBoundingClientRect().top)),
      );
      expect(new Set(tops).size, `counters on ${listPage.name} span ${new Set(tops).size} rows`).toBe(1);

      const clipped = await labels.evaluateAll((nodes) =>
        nodes.filter((node) => node.scrollWidth > node.clientWidth).map((node) => node.textContent),
      );
      expect(clipped, `clipped counter labels on ${listPage.name}`).toEqual([]);
    });
  }

  /**
   * AC2. The plants list is the page the budget is stated against: one
   * counter since #407, the shortest header of the eight, and the one whose
   * old version spent three rows on a single column of stats.
   */
  test("AC2: the /plants list header is at most 140px at 390px", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "mobile", "The 140px budget is specified against a 390px viewport.");

    await LIST_PAGES[0].open(page);

    const box = await page.getByTestId("list-header").boundingBox();
    testInfo.annotations.push({ type: "production list header height", description: `${box?.height}px` });
    console.log(`AC2 /plants list header height: ${box?.height}px`);
    expect(box?.height).toBeLessThanOrEqual(140);
  });

  const MEMBER_HOME_ROWS: [region: string, lists: string[]][] = [
    ["Tus últimos 12 meses", ["Tu energía por mes", "Tu ahorro por mes"]],
    ["Tus mejores horas para autoconsumir", ["Tu consumo por hora"]],
  ];

  const openMemberHomeWithGaps = async (page: Page) => {
    await injectAuthToken(page);
    await seedActiveCommunity(page, FIXED_MEMBER_USER.id);
    await mockAllApiRoutes(page, FIXED_MEMBER_USER);
    await mockMemberHome(page, FIXED_MEMBER_USER, {
      monthly: MEMBER_MONTHLY_SERIES_GAP_INCOMPLETE,
      hourly: MEMBER_HOURLY_PROFILE_GAPS,
    });
    await page.goto("/home/member");
  };

  /**
   * UI-CHT-001 (#425, reversing #201 AC10, under which these blocks scrolled
   * sideways inside their own containers). At phone width the member home's
   * two bar charts are rows: neither the page nor a block scrolls sideways,
   * and no bar series is drawn. Measured rather than captured: a screenshot
   * of a block cannot show the page's width, and a hidden table once widened
   * the whole page to 615 px with every capture still looking plausible.
   */
  test("UI-CHT-001: the member home at 390px has no sideways scroll and no bar chart", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "mobile", "UI-CHT-001 is about phone width: the 390px viewport.");

    await openMemberHomeWithGaps(page);
    for (const [region, lists] of MEMBER_HOME_ROWS) {
      for (const list of lists) {
        await expect(page.getByRole("region", { name: region }).getByRole("list", { name: list })).toBeVisible();
      }
    }
    await stabilizePage(page);

    expect(await page.locator(BAR_SERIES).count(), "bar series drawn").toBe(0);
    const widths = await page.evaluate(() => ({
      viewport: window.innerWidth,
      document: document.documentElement.scrollWidth,
    }));
    expect(widths).toEqual({ viewport: 390, document: 390 });

    for (const [name] of MEMBER_HOME_ROWS) {
      // Structural: a sideways scroller is any element, the region included,
      // whose computed overflow lets it scroll and whose content is wider.
      const scrollers = await page.getByRole("region", { name }).evaluate((region) =>
        [region, ...region.querySelectorAll("*")]
          .filter((el) => ["auto", "scroll"].includes(getComputedStyle(el).overflowX) && el.scrollWidth > el.clientWidth)
          .map((el) => `${el.tagName.toLowerCase()} ${el.scrollWidth} > ${el.clientWidth}`),
      );
      expect(scrollers, `${name} scrolls sideways`).toEqual([]);
    }
  });

  /**
   * The noMobileBarCharts fixture asserts that a selector matches nothing on
   * a phone, which a selector that matches nothing anywhere would pass too.
   * This keeps it honest: from sm up the same page draws its bar charts, and
   * the selector must find them.
   */
  test("UI-CHT-001: the bar-series selector the mobile check relies on still matches a drawn bar chart", async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "From sm up the member home draws its bar charts.");

    await openMemberHomeWithGaps(page);
    // Structural: ApexCharts' SVG has no role or name of its own.
    await expect(page.locator("svg.apexcharts-svg")).toHaveCount(3);
    expect(await page.locator(BAR_SERIES).count()).toBeGreaterThan(0);
  });

  /**
   * #220. The same two charts, measured over time rather than at one instant.
   *
   * The scroll area once let its content's height decide its width: one pixel
   * of hidden hover chrome below the chart gave it a vertical scrollbar, the
   * scrollbar narrowed it, ApexCharts redrew at the new width, and the redraw
   * removed the scrollbar again -- a loop for as long as the pointer stayed on
   * the chart. None of it shows in a capture: a screenshot is one frame taken
   * with the pointer elsewhere, and headless Chromium hides scrollbars unless
   * told not to. So these tests run with real scrollbars, move the pointer, and
   * measure (see the file-level test.use); the hidden-table defect on this
   * screen (#201) was likewise invisible to every capture and only surfaced
   * through a number.
   *
   * From sm up only: below it the member home mounts no chart (UI-CHT-001).
   */
  test.describe("#220: the member home's charts hold still", () => {
    test.skip(({ isMobile }) => isMobile, "UI-CHT-001: below sm the member home mounts no chart, only rows.");

    // The assertions below are soft: every chart is measured even after one
    // fails, so a failure says whether one chart regressed or both, and whether
    // the loop runs as well as the overflow that starts it.
    const CHARTS = ["Tus últimos 12 meses", "Tus mejores horas para autoconsumir"];

    // A size change reaches a ResizeObserver, and a wheel's scroll reaches
    // scrollTop, within a frame or two of what causes it, so a value that has
    // held this many frames in a row has settled. Counted in frames, so a
    // loaded machine waits longer rather than less. MAX_FRAMES bounds the
    // wait, so a chart that never settles fails on the assertions below rather
    // than on the test timeout.
    const SETTLE_FRAMES = 5;
    const MAX_FRAMES = 120;

    const openMemberHome = async (page: Page) => {
      await injectAuthToken(page);
      await seedActiveCommunity(page, FIXED_MEMBER_USER.id);
      await mockAllApiRoutes(page, FIXED_MEMBER_USER);
      await mockMemberHome(page, FIXED_MEMBER_USER, {
        monthly: MEMBER_MONTHLY_SERIES_GAP_INCOMPLETE,
        hourly: MEMBER_HOURLY_PROFILE_GAPS,
      });
      await page.goto("/home/member");
      // Structural: ApexCharts' SVG has no role or name of its own.
      await expect(page.locator("svg.apexcharts-svg")).toHaveCount(3);
      await stabilizePage(page);
    };

    /**
     * Structural: the scroll container is the chart canvas's nearest
     * horizontally scrolling ancestor. Tagged so the measurements below can
     * address it.
     */
    const tagScroller = (page: Page, name: string) =>
      page.getByRole("region", { name }).evaluate((region) => {
        let el = region.querySelector(".apexcharts-canvas")?.parentElement ?? null;
        while (el && getComputedStyle(el).overflowX !== "auto") el = el.parentElement;
        el?.setAttribute("data-chart-scroller", "");
        return el !== null;
      });

    /** What a reader would see change: the area's size, each chart's size, and any vertical overflow. */
    const measure = (page: Page, name: string) =>
      page
        .getByRole("region", { name })
        .locator("[data-chart-scroller]")
        .evaluate((scroller: HTMLElement) => ({
          width: scroller.offsetWidth,
          height: scroller.offsetHeight,
          verticalScrollbar: scroller.offsetWidth - scroller.clientWidth,
          verticalOverflow: scroller.scrollHeight - scroller.clientHeight,
          charts: [...scroller.querySelectorAll(".apexcharts-canvas")].map((canvas) => {
            const box = canvas.getBoundingClientRect();
            return { width: box.width, height: box.height };
          }),
        }));

    test("#220 AC1, AC2, AC4: moving the pointer across either chart redraws nothing and resizes nothing", async ({
      page,
    }) => {
      await openMemberHome(page);

      for (const name of CHARTS) {
        expect(await tagScroller(page, name), `${name} has a scroll container`).toBe(true);
        const region = page.getByRole("region", { name });
        await region.scrollIntoViewIfNeeded();

        // Soft, so that a failure here still lets the sweep below report whether the loop runs.
        const settled = await measure(page, name);
        expect.soft(settled.verticalOverflow, `${name}: vertical overflow once settled`).toBe(0);
        expect.soft(settled.verticalScrollbar, `${name}: vertical scrollbar once settled`).toBe(0);

        // Count every size change of the area, the box the charts measure, and
        // each chart; mark each SVG so a redraw, which replaces it, shows.
        await region.locator("[data-chart-scroller]").evaluate(async (scroller) => {
          const watched = [scroller, scroller.firstElementChild!, ...scroller.querySelectorAll(".apexcharts-canvas")];
          const state = { resizes: 0, triggers: 0, ready: false };
          (scroller as unknown as { resizeLog: typeof state }).resizeLog = state;
          // A ResizeObserver reports every observed element once on observe;
          // only what follows is a change.
          new ResizeObserver(() => {
            if (state.ready) state.resizes += 1;
          }).observe(watched[0]);
          watched.slice(1).forEach((el) =>
            new ResizeObserver(() => {
              if (state.ready) state.resizes += 1;
            }).observe(el),
          );
          // What makes ApexCharts redraw, 150 ms later: a size change of its
          // element's parent, or a window resize (_parentResizeCallback and
          // _windowResizeHandler in apexcharts.js). Counted apart from the
          // sizes asserted below, only to know whether a redraw is coming.
          scroller.querySelectorAll(".apexcharts-canvas").forEach((canvas) => {
            const parent = canvas.parentElement?.parentElement;
            if (!parent) return;
            new ResizeObserver(() => {
              if (state.ready) state.triggers += 1;
            }).observe(parent);
          });
          window.addEventListener("resize", () => {
            if (state.ready) state.triggers += 1;
          });
          scroller.querySelectorAll("svg.apexcharts-svg").forEach((svg) => svg.setAttribute("data-drawn-before-sweep", ""));
          await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
          state.ready = true;
        });

        // Sweep every chart in the area along three rows, measuring at every
        // step: hover chrome only exists while the pointer is on the chart.
        const whileHovering = { verticalOverflow: 0, verticalScrollbar: 0 };
        const canvases = region.locator(".apexcharts-canvas");
        for (let c = 0; c < (await canvases.count()); c++) {
          const box = (await canvases.nth(c).boundingBox())!;
          for (const row of [0.2, 0.6, 0.95]) {
            for (let step = 1; step < 24; step++) {
              await page.mouse.move(box.x + (box.width * step) / 24, box.y + box.height * row);
              const during = await measure(page, name);
              whileHovering.verticalOverflow = Math.max(whileHovering.verticalOverflow, during.verticalOverflow);
              whileHovering.verticalScrollbar = Math.max(whileHovering.verticalScrollbar, during.verticalScrollbar);
            }
          }
        }
        // Wait for the last move's size changes, if any, to stop.
        const triggered = await region.locator("[data-chart-scroller]").evaluate(
          async (scroller, { settleFrames, maxFrames }) => {
            const log = (scroller as unknown as { resizeLog: { resizes: number; triggers: number } }).resizeLog;
            const count = () => log.resizes + log.triggers;
            let last = count();
            let held = 0;
            for (let frame = 0; frame < maxFrames && held < settleFrames; frame++) {
              await new Promise((resolve) => requestAnimationFrame(resolve));
              held = count() === last ? held + 1 : 0;
              last = count();
            }
            return log.triggers > 0;
          },
          { settleFrames: SETTLE_FRAMES, maxFrames: MAX_FRAMES },
        );
        // With no trigger there is no redraw to wait for. With one, wait for
        // the redraw it scheduled, so the assertions below see it.
        if (triggered) {
          await expect
            .soft(
              region.locator("svg.apexcharts-svg:not([data-drawn-before-sweep])"),
              `${name}: the redraw ApexCharts schedules after its parent or the window resized`,
            )
            .not.toHaveCount(0);
        }

        expect
          .soft(whileHovering, `${name}: the most vertical overflow and scrollbar seen while hovering`)
          .toEqual({ verticalOverflow: 0, verticalScrollbar: 0 });
        expect.soft(await measure(page, name), `${name}: dimensions after the sweep`).toEqual(settled);
        const after = await region.locator("[data-chart-scroller]").evaluate((scroller) => ({
          resizes: (scroller as unknown as { resizeLog: { resizes: number } }).resizeLog.resizes,
          redrawn: scroller.querySelectorAll("svg.apexcharts-svg:not([data-drawn-before-sweep])").length,
        }));
        expect.soft(after, `${name}: size changes and redraws during the sweep`).toEqual({ resizes: 0, redrawn: 0 });

        await page.mouse.move(0, 0);
      }
    });

    test("#220 AC1: the chart containers cannot scroll vertically, even when something reaches below them", async ({ page }) => {
      await openMemberHome(page);

      for (const name of CHARTS) {
        expect(await tagScroller(page, name), `${name} has a scroll container`).toBe(true);
        const scroller = page.getByRole("region", { name }).locator("[data-chart-scroller]");
        await scroller.scrollIntoViewIfNeeded();
        await page.mouse.move(0, 0);
        const widthBefore = await scroller.evaluate((el) => el.clientWidth);

        // Overflow it on purpose, the way the hover chrome did: something
        // positioned inside a chart that reaches below the area. What the area
        // does with that decides whether a future overflow can start the loop.
        await scroller.evaluate((el) => {
          const probe = document.createElement("div");
          probe.setAttribute("data-overflow-probe", "");
          Object.assign(probe.style, { position: "absolute", left: "0", top: "100%", width: "1px", height: `${el.clientHeight}px` });
          el.querySelector(".apexcharts-canvas")!.appendChild(probe);
        });
        const box = (await scroller.boundingBox())!;
        await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
        // The wheel resolves before the scroll it causes is applied: wait for
        // the container to receive it, then for its scroll position to hold.
        await scroller.evaluate((el) => {
          (el as unknown as { wheelSeen: Promise<void> }).wheelSeen = new Promise((resolve) =>
            el.addEventListener("wheel", () => resolve(), { once: true, passive: true }),
          );
        });
        await page.mouse.wheel(0, 200);
        await scroller.evaluate(
          async (el, { settleFrames, maxFrames }) => {
            const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve));
            let seen = false;
            void (el as unknown as { wheelSeen: Promise<void> }).wheelSeen.then(() => (seen = true));
            for (let frame = 0; frame < maxFrames && !seen; frame++) await nextFrame();
            let last = el.scrollTop;
            let held = 0;
            for (let frame = 0; frame < maxFrames && held < settleFrames; frame++) {
              await nextFrame();
              held = el.scrollTop === last ? held + 1 : 0;
              last = el.scrollTop;
            }
          },
          { settleFrames: SETTLE_FRAMES, maxFrames: MAX_FRAMES },
        );

        const overflowed = await scroller.evaluate((el: HTMLElement) => ({
          scrollTop: el.scrollTop,
          verticalScrollbar: el.offsetWidth - el.clientWidth,
          clientWidth: el.clientWidth,
        }));
        expect.soft(overflowed, `${name} with content reaching below it`).toEqual({
          scrollTop: 0,
          verticalScrollbar: 0,
          clientWidth: widthBefore,
        });

        await scroller.evaluate((el) => el.querySelector("[data-overflow-probe]")!.remove());
      }
    });
  });

  // -------------------------------------------------------------------------
  // Page containers
  // -------------------------------------------------------------------------

  /**
   * Every page that lays its sections out with sxStyles.pageContainerFull, each
   * opened with the persona and mocks of its own capture.
   */
  const CONTAINER_PAGES: { name: string; open: (page: Page) => Promise<void> }[] = [
    ...[
      ["/profile", "/profile"],
      ["/change-password", "/change-password"],
    ].map(([name, path]) => ({
      name,
      open: async (page: Page) => {
        await injectAuthToken(page);
        await seedActiveCommunity(page, FIXED_MEMBER_USER.id);
        await mockAllApiRoutes(page, FIXED_MEMBER_USER);
        await page.goto(path);
      },
    })),
    ...[
      ["/platform-admins", "/platform-admins"],
      ["/communities", "/communities"],
      ["/communities/:communityId/admins", `/communities/${FIXED_COMMUNITY_ID}/admins`],
    ].map(([name, path]) => ({
      name,
      open: async (page: Page) => {
        await injectAuthToken(page);
        await mockAllApiRoutes(page, FIXED_PLATFORM_ADMIN_USER);
        await mockCommunityAdminsRoutes(page, FIXED_PLATFORM_ADMIN_USER);
        await mockPlatformAdminsRoutes(page, FIXED_PLATFORM_ADMIN_USER);
        await page.goto(path);
      },
    })),
    ...(
      [
        ["/members", "/members", mockCommunityManagementRoutes],
        ["/integrations", "/integrations", mockCommunityManagementRoutes],
      ] as [string, string, ((page: Page) => Promise<void>)?][]
    ).map(([name, path, mockPageRoutes]) => ({
      name,
      open: async (page: Page) => {
        await injectAuthToken(page);
        await seedActiveCommunity(page, FIXED_COMMUNITY_ADMIN_USER.id);
        await mockAllApiRoutes(page, FIXED_COMMUNITY_ADMIN_USER);
        await mockPageRoutes?.(page);
        await page.goto(path);
      },
    })),
  ];

  /**
   * #211 AC1. pageContainerFull pads its sections at phone width, and so do the
   * hero and form panels around and inside it. The padding must sit inside the
   * 100% width, not on top of it. Two places can show the overflow. The document's scroll width catches a page that scrolls
   * sideways. Half of these pages clip their root with overflow:hidden, which
   * keeps the document at 390px while cutting the right edge of every section
   * off, so the page's root box is measured too: its scroll width counts what
   * it clips.
   *
   * Measured on the mobile project, whose emulated scrollbars overlay the
   * content and take no width, as on a phone, even with the real scrollbars
   * this file runs with (see the file-level test.use). The check is mobile-only
   * and says nothing about a desktop scrollbar's width.
   */
  for (const containerPage of CONTAINER_PAGES) {
    test(`#211 AC1: ${containerPage.name} stays within a 390px viewport`, async ({ page }, testInfo) => {
      test.skip(testInfo.project.name !== "mobile", "AC1 is specified against a 390px viewport.");

      await containerPage.open(page);
      const heading = page.getByRole("main").getByRole("heading", { level: 1 });
      await expect(heading).toBeVisible();
      await stabilizePage(page);

      const widths = await heading.evaluate((h1) => {
        // Structural: the page's root box is the main region's child that holds
        // the page's heading; it has no role or name of its own.
        let root: HTMLElement = h1 as HTMLElement;
        while (root.parentElement && root.parentElement.id !== "main-content") root = root.parentElement;
        return {
          viewport: document.documentElement.clientWidth,
          document: document.documentElement.scrollWidth,
          rootScroll: root.scrollWidth,
          rootClient: root.clientWidth,
        };
      });
      expect(widths.document, `${containerPage.name} scrolls sideways`).toBeLessThanOrEqual(widths.viewport);
      expect(widths.rootScroll, `${containerPage.name} overflows its root box`).toBeLessThanOrEqual(widths.rootClient);
    });
  }
});

/**
 * #247. The historical analysis page's supply selector at phone width: the
 * trigger and the bottom sheet it opens fit a 390px viewport, the longest
 * option (a long name, a CUPS and the "Punto de planta" tag) wraps instead of
 * widening anything, and the page never scrolls sideways.
 */
test.describe("#247: the historical analysis supply selector", () => {
  const LONG_PLANT_SUPPLY: SupplyResponse = {
    ...FIXED_SUPPLY,
    id: "dddddddd-eeee-ffff-0000-111111111111",
    code: "ES0031300806333002ET0F",
    name: "Cubierta fotovoltaica del polideportivo municipal de Luco de Jiloca",
    plant: { id: FIXED_PLANT_ID, name: "Planta Solar 1" },
  };

  test("UI-HIS-001 at 390px the selector and its bottom sheet fit, and the page never scrolls sideways", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "mobile", "The bottom sheet is the selector below sm; the budget is a 390px viewport.");

    await injectAuthToken(page);
    await seedActiveCommunity(page, FIXED_MEMBER_USER.id);
    await mockAllApiRoutes(page, FIXED_MEMBER_USER);
    // Registered after mockAllApiRoutes so it wins: the member's own listing,
    // with a plant supply whose label is longer than a phone is wide.
    await page.route(
      (url) => url.href.includes(`/api/v1/users/${FIXED_MEMBER_USER.id}/supplies`),
      (route) =>
        route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify([FIXED_SUPPLY, LONG_PLANT_SUPPLY]) }),
    );
    await page.goto("/historical-analysis");

    const trigger = page.getByRole("button", { name: /^Punto de suministro/ });
    await expect(trigger).toBeVisible();
    await stabilizePage(page);

    const pageWidths = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      document: document.documentElement.scrollWidth,
    }));
    expect(pageWidths.document, "the page scrolls sideways").toBeLessThanOrEqual(pageWidths.viewport);
    const triggerBox = await trigger.boundingBox();
    expect(triggerBox!.x + triggerBox!.width, "the trigger reaches past the viewport").toBeLessThanOrEqual(390);

    await trigger.click();
    const sheet = page.getByRole("dialog", { name: "Punto de suministro" });
    await expect(sheet).toBeVisible();
    await stabilizePage(page);

    const sheetBox = await sheet.boundingBox();
    expect(sheetBox!.x, "the sheet starts off-screen").toBeGreaterThanOrEqual(0);
    expect(sheetBox!.x + sheetBox!.width, "the sheet is wider than the viewport").toBeLessThanOrEqual(390);
    expect(sheetBox!.y + sheetBox!.height, "the sheet reaches below the viewport").toBeLessThanOrEqual(844);
    const sheetScroll = await sheet.evaluate((element) => ({ scroll: element.scrollWidth, client: element.clientWidth }));
    expect(sheetScroll.scroll, "the sheet scrolls sideways").toBeLessThanOrEqual(sheetScroll.client);

    const radios = sheet.getByRole("radio");
    await expect(radios).toHaveCount(3);
    const longOption = sheet.getByText(LONG_PLANT_SUPPLY.name!, { exact: false });
    const optionBox = await longOption.boundingBox();
    expect(optionBox!.x + optionBox!.width, "the long option is cut off").toBeLessThanOrEqual(sheetBox!.x + sheetBox!.width);
    await expect(sheet.getByText("Punto de planta")).toBeInViewport();
  });
});

/**
 * #385. A community admin who owns no supplies here, opening a member's supply
 * from its detail page: at phone width the selector's bottom sheet holds the
 * viewed supply alone -- no "Todos mis puntos", no footer -- and the page never
 * scrolls sideways.
 */
test.describe("#385: the historical analysis selector for a community admin who owns no supplies", () => {
  const VIEWED: SupplyResponse = { ...FIXED_SUPPLY, capabilities: COMMUNITY_ADMIN_SUPPLY_CAPABILITIES };

  test("UI-HIS-001 AC7 at 390px the sheet holds the viewed supply alone, and the page never scrolls sideways", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "mobile", "The bottom sheet is the selector below sm; the budget is a 390px viewport.");

    await injectAuthToken(page);
    await seedActiveCommunity(page, FIXED_COMMUNITY_ADMIN_USER.id);
    await mockAllApiRoutes(page, FIXED_COMMUNITY_ADMIN_USER);
    // Registered after mockAllApiRoutes so they win: the admin owns nothing
    // here, and the member's supply, its energy metrics (the anchor and the
    // period alike) and its daily series.
    const json = (body: unknown) => ({ status: 200, contentType: "application/json", body: JSON.stringify(body) });
    await page.route(
      (url) => url.pathname.endsWith(`/api/v1/users/${FIXED_COMMUNITY_ADMIN_USER.id}/supplies`),
      (route) => route.fulfill(json([])),
    );
    await page.route(
      (url) => url.pathname.endsWith(`/api/v1/supplies/${VIEWED.id}`),
      (route) => route.fulfill(json(VIEWED)),
    );
    await page.route(
      (url) => url.pathname.endsWith(`/api/v1/supplies/${VIEWED.id}/energy-metrics`),
      (route) => route.fulfill(json(SUPPLY_ENERGY_METRICS)),
    );
    await page.route(
      (url) => url.pathname.endsWith(`/api/v1/supplies/${VIEWED.id}/consumption/daily`),
      (route) => route.fulfill(json(plantSupplyDailySeries("2026/08/01", 31, VIEWED.code))),
    );
    await page.goto(`/historical-analysis?supplyId=${VIEWED.id}`);

    const trigger = page.getByRole("button", { name: /^Punto de suministro/ });
    await expect(trigger).toBeVisible();
    await expect(page.getByRole("region", { name: "De la energía que te tocó" })).toBeVisible();
    // The viewed supply is enabled: no footer about disabled supplies (UI-HIS-001, #474).
    await expect(page.getByText("Un punto dado de baja solo tiene datos hasta el día anterior a su fecha de baja.")).toHaveCount(0);
    await stabilizePage(page);

    const pageWidths = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      document: document.documentElement.scrollWidth,
    }));
    expect(pageWidths.document, "the page scrolls sideways").toBeLessThanOrEqual(pageWidths.viewport);
    const triggerBox = await trigger.boundingBox();
    expect(triggerBox!.x + triggerBox!.width, "the trigger reaches past the viewport").toBeLessThanOrEqual(390);

    await trigger.click();
    const sheet = page.getByRole("dialog", { name: "Punto de suministro" });
    await expect(sheet).toBeVisible();
    await stabilizePage(page);

    const sheetBox = await sheet.boundingBox();
    expect(sheetBox!.x, "the sheet starts off-screen").toBeGreaterThanOrEqual(0);
    expect(sheetBox!.x + sheetBox!.width, "the sheet is wider than the viewport").toBeLessThanOrEqual(390);
    expect(sheetBox!.y + sheetBox!.height, "the sheet reaches below the viewport").toBeLessThanOrEqual(844);
    const sheetScroll = await sheet.evaluate((element) => ({ scroll: element.scrollWidth, client: element.clientWidth }));
    expect(sheetScroll.scroll, "the sheet scrolls sideways").toBeLessThanOrEqual(sheetScroll.client);

    await expect(sheet.getByRole("heading", { level: 3 })).toHaveText(["Punto que estás consultando"]);
    await expect(sheet.getByRole("radio")).toHaveCount(1);
    await expect(sheet.getByRole("radio", { name: new RegExp(`^${VIEWED.name}`) })).toBeChecked();
    await expect(sheet.getByRole("radio", { name: "Todos mis puntos" })).toHaveCount(0);
  });
});

/**
 * #474. A supply that left its community is listed in "Mi consumo y ahorro"
 * with its status on its first line. jsdom sees the styles but lays out
 * nothing, so this measures what UI-HIS-001 promises: a long name and the
 * status both wrap inside the field and the option, nothing is cut, and the
 * page never scrolls sideways. No screenshot: every property is measured.
 */
test.describe("#474: a supply that left its community in the historical analysis selector", () => {
  const LEFT: SupplyResponse = {
    ...FIXED_SUPPLY,
    id: "cccccccc-dddd-eeee-ffff-000000000474",
    code: "ES0021000000000474AA",
    name: "Nave industrial del polígono de La Charluca, parcela catorce",
    enabled: false,
    statusEffectiveDate: "2026-07-15",
  };
  const STATUS = "De baja desde el 15/07/2026";

  /** The element wraps its text and is wide enough for it: nothing is cut. */
  async function expectUncut(element: Locator, what: string) {
    await expect(element).toBeVisible();
    const box = await element.evaluate((node) => {
      const style = getComputedStyle(node);
      return { scroll: node.scrollWidth, client: node.clientWidth, textOverflow: style.textOverflow, whiteSpace: style.whiteSpace };
    });
    expect(box.scroll, `${what} is wider than its box`).toBeLessThanOrEqual(box.client);
    expect(box.whiteSpace, `${what} does not wrap`).toBe("normal");
  }

  test("UI-HIS-001 AC7 a long name and the status wrap, uncut, in the field and the option, and the page never scrolls sideways", async ({ page }, testInfo) => {
    await freezeClock(page);
    await injectAuthToken(page);
    await seedActiveCommunity(page, FIXED_MEMBER_USER.id);
    await mockAllApiRoutes(page, FIXED_MEMBER_USER);
    await mockOwnSupplyHistory(page, FIXED_MEMBER_USER, LEFT, {
      metrics: SUPPLY_ENERGY_METRICS,
      daily: plantSupplyDailySeries("2026/08/01", 31, LEFT.code),
    });
    await page.goto(`/historical-analysis?supplyId=${LEFT.id}`);

    const mobile = testInfo.project.name === "mobile";
    const trigger = page.getByRole(mobile ? "button" : "combobox", { name: /^Punto de suministro/ });
    await expect(page.getByRole("note").filter({ hasText: "Este punto está de baja desde el 15/07/2026." })).toBeVisible();
    await stabilizePage(page);

    await expectUncut(trigger.getByText(LEFT.name!), "the field's name");
    await expectUncut(trigger.getByText(STATUS), "the field's status");
    const pageWidths = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      document: document.documentElement.scrollWidth,
    }));
    expect(pageWidths.document, "the page scrolls sideways").toBeLessThanOrEqual(pageWidths.viewport);

    await trigger.click();
    const option = mobile
      ? page.getByRole("dialog", { name: "Punto de suministro" }).locator("label").filter({ hasText: STATUS })
      : page.getByRole("listbox").getByRole("option", { name: new RegExp(STATUS) });
    await expect(option).toBeVisible();
    await stabilizePage(page);
    await expectUncut(option.getByText(LEFT.name!), "the option's name");
    await expectUncut(option.getByText(STATUS), "the option's status");
    // Name and status on the first line, the CUPS under them.
    const nameBox = await option.getByText(LEFT.name!).boundingBox();
    const codeBox = await option.getByText(LEFT.code).boundingBox();
    expect(codeBox!.y, "the CUPS is not on a line of its own").toBeGreaterThanOrEqual(nameBox!.y + nameBox!.height - 1);
  });
});

/**
 * UI-LST-001. From a 1024px viewport a records list is a table, and with the
 * side menu open no table may scroll sideways: a value that does not fit moves
 * under the name instead. Measured at exactly 1024px, the narrowest viewport
 * that shows the table, on each of the four list pages, with values long
 * enough to need folding. The long values are copies of the shared fixtures,
 * served to these tests alone. The supply, plant and sharing agreement lists
 * are measured as a community admin, the caller whose table has the most
 * columns (#348, #349, #350).
 *
 * Desktop project only: the side menu is persistent from 768px, so it is open
 * at 1024px, and the real scrollbars this file runs with take their width.
 */
test.describe("UI-LST-001 the list tables fit a 1024px viewport with the side menu open", () => {
  /** `colors.divider` as getComputedStyle reports it: "rgb(r, g, b)". */
  const dividerRgb = `rgb(${[1, 3, 5].map((at) => parseInt(colors.divider.slice(at, at + 2), 16)).join(", ")})`;
  const HAIRLINE = `1px solid ${dividerRgb}`;
  const LAST_ROW_BORDER = "1px solid rgba(0, 0, 0, 0)";
  const LONG = "Cooperativa Energética Comunitaria de la Vega Baja del Segura y Comarca";
  const longCommunity: CommunityResponse = {
    id: FIXED_COMMUNITY_ID,
    name: LONG,
    code: "COOP-VEGA-BAJA-SEGURA-2026",
    legalId: "F12345678",
    address: "Avenida de la Constitución Española, 1978, Bloque 4, Escalera B, 03300 Orihuela (Alicante)",
    enabled: true,
    adminNames: ["Encarnación Martínez-Albaladejo", "Maximiliano Fernández de Córdoba", "Rosa Activa Gómez"],
    memberCount: 1284,
    supplyPointCount: 12840,
    capabilities: communityCapabilitiesFor(FIXED_PLATFORM_ADMIN_USER),
  };
  const longEmail = "encarnacion.martinez.albaladejo.cooperativa@telefonica-empresas.example";
  // Every value a supply row shows, at its longest: a long name and address, an
  // owner with a member number, a plant mark, and a disabled supply's badge.
  const longSupplies: SupplyResponse[] = [
    {
      ...FIXED_SUPPLY,
      name: `${FIXED_SUPPLY.name} ${LONG}`,
      address: `${LONG}, Avenida de la Constitución Española 1978, Bloque 4, Escalera B, 03300 Orihuela`,
      ownerRecord: { fullName: "Encarnación Martínez-Albaladejo Fernández de Córdoba", memberNumber: 12840, contactEmail: longEmail, address: null, phoneNumber: null },
      plant: { id: FIXED_PLANT_ID, name: `Planta fotovoltaica ${LONG}` },
      capabilities: COMMUNITY_ADMIN_SUPPLY_CAPABILITIES,
    },
    {
      ...FIXED_SUPPLY_2,
      name: `${FIXED_SUPPLY_2.name} ${LONG}`,
      enabled: false,
      ownerRecord: null,
      capabilities: COMMUNITY_ADMIN_SUPPLY_CAPABILITIES,
    },
  ];

  // Every value a plant row shows, at its longest, and a plant still being set
  // up, whose CAU and connection date read "Sin CAU" and "Sin fecha de conexión".
  const longPlants: PlantResponse[] = [
    {
      ...FIXED_PLANT,
      name: `Planta fotovoltaica ${LONG}`,
      address: `${LONG}, Avenida de la Constitución Española 1978, Bloque 4, Escalera B, 03300 Orihuela`,
      peakPowerKWp: 12840.25,
      nominalPowerKW: 11250.75,
    },
    {
      ...FIXED_PLANT,
      id: "dddddddd-eeee-ffff-0000-333333333333",
      name: `Cubierta del polideportivo ${LONG}`,
      regulatoryCode: null,
      connectionDate: null,
    },
  ];

  // Every value an agreement row shows, at its longest: a long name, long
  // notes, a long filename and the longest edit date, and an agreement without
  // a file, whose file line reads "Sin fichero" (as the superseded one does too).
  const longAgreements = [
    {
      ...FIXED_SHARING_AGREEMENTS[0],
      name: `Reparto vecinos bloque A ${LONG}`,
      notes: `Coeficientes acordados en la asamblea anual de la comunidad. ${LONG}, ${LONG}`,
      file: { ...FIXED_SHARING_AGREEMENTS[0].file, filename: `ES1234567890123456AB1F_2024_${LONG.replaceAll(" ", "_")}.txt` },
    },
    {
      ...FIXED_SHARING_AGREEMENTS[1],
      name: `Reparto ampliación bloque B ${LONG}`,
      updatedAt: "2024-09-20T10:00:00Z",
      file: null,
    },
    { ...FIXED_SHARING_AGREEMENTS[2], nominalPowerKW: 12840.25 },
  ];

  /** `minNameWidth`: the narrowest the name column may be on that page; below it, long names are cut. */
  const LIST_TABLES: { name: string; open: (page: Page) => Promise<void>; minNameWidth?: number }[] = [
    {
      name: "/members",
      open: async (page) => {
        await seedActiveCommunity(page, FIXED_COMMUNITY_ADMIN_USER.id);
        await mockAllApiRoutes(page, FIXED_COMMUNITY_ADMIN_USER);
        await mockCommunityManagementRoutes(page, {
          memberships: FIXED_MEMBERSHIPS.map((membership) => ({
            ...membership,
            fullName: `${membership.fullName} ${LONG}`,
            contactEmail: membership.contactEmail && longEmail,
          })),
        });
        await page.goto("/members");
      },
    },
    {
      name: "/supply-points",
      // The CUPS and the owner have columns of their own; the name keeps room to be read.
      minNameWidth: 180,
      open: async (page) => {
        await seedActiveCommunity(page, FIXED_COMMUNITY_ADMIN_USER.id);
        await mockAllApiRoutes(page, FIXED_COMMUNITY_ADMIN_USER);
        // Registered last, so it wins for the community's listing.
        await page.route(
          (url) => url.pathname === `/api/v1/communities/${FIXED_COMMUNITY_ID}/supplies`,
          (route) =>
            route.fulfill({
              status: 200,
              contentType: "application/json",
              body: JSON.stringify({ ...PAGED_SUPPLIES, items: longSupplies, totalElements: longSupplies.length }),
            }),
        );
        await page.goto("/supply-points");
        // The long rows, not the shared fixture: a budget over the wrong rows proves nothing.
        await expect(page.getByRole("link", { name: longSupplies[0].name ?? "" })).toBeVisible();
      },
    },
    {
      name: "/plants",
      // The CAU, the power and the connection date have columns of their own;
      // the inverter sits under the name, so the name keeps room to be read.
      minNameWidth: 180,
      open: async (page) => {
        await seedActiveCommunity(page, FIXED_COMMUNITY_ADMIN_USER.id);
        await mockAllApiRoutes(page, FIXED_COMMUNITY_ADMIN_USER);
        // Registered last, so it wins for the community's listing.
        await page.route(
          (url) => url.pathname === `/api/v1/communities/${FIXED_COMMUNITY_ID}/plants`,
          (route) =>
            route.fulfill({
              status: 200,
              contentType: "application/json",
              body: JSON.stringify({ ...PAGED_PLANTS, items: longPlants, totalElements: longPlants.length }),
            }),
        );
        await page.goto("/plants");
        // The long rows, not the shared fixture: a budget over the wrong rows proves nothing.
        await expect(page.getByRole("link", { name: longPlants[0].name })).toBeVisible();
        await expect(page.getByText("Sin fecha de conexión")).toBeVisible();
      },
    },
    {
      name: "/plants/:plantId/sharing-agreements",
      // The status, the power and the date have columns of their own; the file
      // and the notes sit under the name, so the name keeps room to be read.
      minNameWidth: 180,
      open: async (page) => {
        await seedActiveCommunity(page, FIXED_COMMUNITY_ADMIN_USER.id);
        await mockAllApiRoutes(page, FIXED_COMMUNITY_ADMIN_USER);
        await mockSharingAgreementsPlantRoutes(page, longAgreements);
        await page.goto(`/plants/${FIXED_PLANT_ID}/sharing-agreements`);
        // The long rows, not the shared fixture: a budget over the wrong rows proves nothing.
        await expect(page.getByRole("link", { name: longAgreements[0].name })).toBeVisible();
        await expect(page.getByText("Sin fichero").first()).toBeVisible();
      },
    },
    {
      name: "/communities",
      // Everything that does not fit sits under the name, so the name keeps room to be read.
      minNameWidth: 180,
      open: async (page) => {
        await mockAllApiRoutes(page, FIXED_PLATFORM_ADMIN_USER);
        // Registered last, so it wins for the list itself.
        await page.route(
          (url) => url.pathname === "/api/v1/communities",
          (route) =>
            route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify([longCommunity]) }),
        );
        await page.goto("/communities");
      },
    },
    {
      name: "/communities/:communityId/admins",
      open: async (page) => {
        await mockAllApiRoutes(page, FIXED_PLATFORM_ADMIN_USER);
        await mockCommunityAdminsRoutes(page, FIXED_PLATFORM_ADMIN_USER, {
          admins: FIXED_COMMUNITY_ADMINS.map((admin) => ({
            ...admin,
            fullName: `${admin.fullName} ${LONG}`,
            contactEmail: admin.contactEmail && longEmail,
          })),
        });
        await page.goto(`/communities/${FIXED_COMMUNITY_ID}/admins`);
      },
    },
    {
      name: "/platform-admins",
      open: async (page) => {
        await mockAllApiRoutes(page, FIXED_PLATFORM_ADMIN_USER);
        await mockPlatformAdminsRoutes(page, FIXED_PLATFORM_ADMIN_USER, {
          admins: FIXED_PLATFORM_ADMINS.map((admin) => ({
            ...admin,
            fullName: `${admin.fullName} ${LONG}`,
            email: admin.email && longEmail,
          })),
        });
        await page.goto("/platform-admins");
      },
    },
  ];

  for (const listTable of LIST_TABLES) {
    test(`UI-LST-001 ${listTable.name} shows its table without sideways scroll`, async ({ page }, testInfo) => {
      test.skip(testInfo.project.name !== "desktop", "The side menu is persistent only on the desktop project.");

      await page.setViewportSize({ width: 1024, height: 900 });
      await injectAuthToken(page);
      await listTable.open(page);

      const table = page.getByRole("main").getByRole("table");
      await expect(table).toBeVisible();
      await expect(page.getByRole("navigation", { name: "Navegación principal" })).toBeVisible();
      await stabilizePage(page);

      const widths = await table.evaluate((element) => {
        // Structural: the table's scroll container is MUI's TableContainer, its parent; it has no role.
        const container = element.parentElement as HTMLElement;
        return {
          viewport: document.documentElement.clientWidth,
          document: document.documentElement.scrollWidth,
          containerScroll: container.scrollWidth,
          containerClient: container.clientWidth,
          table: Math.round(element.getBoundingClientRect().width),
          columns: [...element.querySelectorAll("thead th")].map((th) => Math.round(th.getBoundingClientRect().width)),
          // A header or a cell whose content is wider than its column is cut by the fixed layout.
          clipped: [...element.querySelectorAll("th, td")]
            .filter((cell) => cell.scrollWidth > cell.clientWidth)
            .map((cell) => cell.textContent),
        };
      });
      testInfo.annotations.push({ type: "column widths", description: `${listTable.name}: ${widths.columns.join(", ")}` });
      console.log(`UI-LST-001 ${listTable.name}: table ${widths.table}px, columns ${widths.columns.join(", ")}`);

      expect(widths.document, `${listTable.name} scrolls sideways`).toBeLessThanOrEqual(widths.viewport);
      expect(widths.containerScroll, `${listTable.name} table overflows its container`).toBeLessThanOrEqual(
        widths.containerClient,
      );
      expect(widths.clipped, `${listTable.name} cells wider than their column`).toEqual([]);
      if (listTable.minNameWidth) {
        expect(widths.columns[0], `${listTable.name} name column width`).toBeGreaterThanOrEqual(listTable.minNameWidth);
      }
    });

    // Measured, not captured: a divider hairline on white is inside the
    // screenshot comparison's per-pixel colour threshold, so no baseline can
    // tell a table with separators from one without (#348).
    test(`#348 ${listTable.name} separates its header and its rows with a hairline`, async ({ page }, testInfo) => {
      test.skip(testInfo.project.name !== "desktop", "The table is the layout from 1024px; the mobile project never shows it.");

      await page.setViewportSize({ width: 1024, height: 900 });
      await injectAuthToken(page);
      await listTable.open(page);

      const table = page.getByRole("main").getByRole("table");
      await expect(table).toBeVisible();
      await stabilizePage(page);

      const borders = await table.evaluate((element) => {
        const borderOf = (cell: Element) => {
          const style = getComputedStyle(cell);
          return `${style.borderBottomWidth} ${style.borderBottomStyle} ${style.borderBottomColor}`;
        };
        const bodyRows = [...element.querySelectorAll("tbody tr")];
        return {
          header: [...new Set([...element.querySelectorAll("thead th")].map(borderOf))],
          between: [...new Set(bodyRows.slice(0, -1).flatMap((row) => [...row.querySelectorAll("td")].map(borderOf)))],
          last: [...new Set([...(bodyRows.at(-1)?.querySelectorAll("td") ?? [])].map(borderOf))],
          rowCount: bodyRows.length,
        };
      });

      expect(borders.rowCount, `${listTable.name} rows`).toBeGreaterThan(0);
      expect(borders.header, `${listTable.name} header border`).toEqual([HAIRLINE]);
      if (borders.rowCount > 1) {
        expect(borders.between, `${listTable.name} border between rows`).toEqual([HAIRLINE]);
      }
      // The panel's edge, or the footer's own hairline, closes the list; the
      // last row keeps the width, so no table changes height.
      expect(borders.last, `${listTable.name} last row border`).toEqual([LAST_ROW_BORDER]);
    });
  }
});

/**
 * #248. The historical analysis period at phone width: the period sheet and
 * the custom range picker it leads to fit a 390x844 viewport, the picker's
 * calendar and its Aplicar button included, and the page never scrolls
 * sideways. Measured, not captured: what the risk is is a box overflowing.
 */
test.describe("#248: the historical analysis period selector", () => {
  test("UI-HIS-006 at 390px the period sheet and the range picker fit, and the page never scrolls sideways", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "mobile", "The bottom sheets are the period selector below sm; the budget is a 390px viewport.");

    await injectAuthToken(page);
    await seedActiveCommunity(page, FIXED_MEMBER_USER.id);
    // Serves the membership's latest published month too, which anchors the period.
    await mockAllApiRoutes(page, FIXED_MEMBER_USER);
    await page.goto("/historical-analysis");

    const trigger = page.getByRole("button", { name: /^Periodo/ });
    await expect(trigger).toBeVisible();
    await stabilizePage(page);

    const fitsViewport = async (name: string, box: { x: number; y: number; width: number; height: number } | null) => {
      expect(box!.x, `${name} starts off-screen`).toBeGreaterThanOrEqual(0);
      expect(box!.x + box!.width, `${name} is wider than the viewport`).toBeLessThanOrEqual(390);
      expect(box!.y + box!.height, `${name} reaches below the viewport`).toBeLessThanOrEqual(844);
    };
    const noSidewaysScroll = async (name: string, element: ReturnType<Page["getByRole"]>) => {
      const widths = await element.evaluate((node) => ({ scroll: node.scrollWidth, client: node.clientWidth }));
      expect(widths.scroll, `${name} scrolls sideways`).toBeLessThanOrEqual(widths.client);
    };

    const pageWidths = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      document: document.documentElement.scrollWidth,
    }));
    expect(pageWidths.document, "the page scrolls sideways").toBeLessThanOrEqual(pageWidths.viewport);
    await fitsViewport("the trigger", await trigger.boundingBox());

    await trigger.click();
    const sheet = page.getByRole("dialog", { name: "Periodo" });
    await expect(sheet).toBeVisible();
    await stabilizePage(page);
    await fitsViewport("the period sheet", await sheet.boundingBox());
    await noSidewaysScroll("the period sheet", sheet);

    await sheet.getByRole("radio", { name: /^Rango personalizado/ }).click();
    const picker = page.getByRole("dialog", { name: "Rango personalizado" });
    await expect(picker).toBeVisible();
    await stabilizePage(page);
    await fitsViewport("the range picker", await picker.boundingBox());
    await noSidewaysScroll("the range picker", picker);
    await fitsViewport("the calendar", await picker.getByRole("grid").boundingBox());
    await expect(picker.getByRole("button", { name: "Aplicar" })).toBeInViewport();
  });
});

/**
 * #249. The period card and the totals at phone width: the card and every
 * tile fit a 390px viewport, the longest note (the estimate label) wraps
 * inside its tile instead of widening it, and the page never scrolls
 * sideways. Measured, not captured: what the risk is is a box overflowing.
 */
test.describe("#249: the historical analysis period card and totals", () => {
  test("UI-HIS-011 at 390px the period card and the four totals fit, and the page never scrolls sideways", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "mobile", "The budget is a 390px viewport.");

    await injectAuthToken(page);
    await seedActiveCommunity(page, FIXED_MEMBER_USER.id);
    // Serves the membership's figures for "Todos mis puntos" too: the period is asked by explicit bounds.
    await mockAllApiRoutes(page, FIXED_MEMBER_USER);
    await page.goto("/historical-analysis");

    const card = page.getByRole("region", { name: "De la energía que te tocó" });
    const totals = page.getByRole("list", { name: "Totales del periodo" });
    await expect(card).toBeVisible();
    await expect(totals.getByRole("listitem")).toHaveCount(4);
    await expect(totals.getByText(/^Estimado con un precio de/)).toBeVisible();
    await stabilizePage(page);

    const pageWidths = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      document: document.documentElement.scrollWidth,
    }));
    expect(pageWidths.document, "the page scrolls sideways").toBeLessThanOrEqual(pageWidths.viewport);

    for (const [name, box] of [
      ["the card", await card.boundingBox()],
      ...(await Promise.all((await totals.getByRole("listitem").all()).map(async (tile, index) => [`tile ${index + 1}`, await tile.boundingBox()] as const))),
    ] as const) {
      expect(box!.x, `${name} starts off-screen`).toBeGreaterThanOrEqual(0);
      expect(box!.x + box!.width, `${name} is wider than the viewport`).toBeLessThanOrEqual(390);
    }
    for (const tile of await totals.getByRole("listitem").all()) {
      const widths = await tile.evaluate((node) => ({ scroll: node.scrollWidth, client: node.clientWidth, text: node.textContent }));
      expect(widths.scroll, `"${widths.text}" overflows its tile`).toBeLessThanOrEqual(widths.client);
    }
  });
});

/**
 * #252. The supply detail page's latest published month at phone width: the
 * period card and every tile of the totals fit a 390px viewport, no tile's
 * text overflows it, and the page never scrolls sideways. Measured, not
 * captured, like the #249 budget it extends.
 */
test.describe("#252: the supply detail page's latest published month", () => {
  test("UI-SUP-014 at 390px the period card and the four totals fit, and the page never scrolls sideways", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "mobile", "The budget is a 390px viewport.");

    await injectAuthToken(page);
    await seedActiveCommunity(page, FIXED_MEMBER_USER.id);
    await mockAllApiRoutes(page, FIXED_MEMBER_USER);
    // Its own route, registered last so it wins: the supply's URL space also answers the supply itself.
    await page.route(
      (url) => url.pathname.endsWith(`/api/v1/supplies/${FIXED_SUPPLY_ID}/energy-metrics`),
      (route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(SUPPLY_ENERGY_METRICS) }),
    );
    await page.goto(`/supply-points/${FIXED_SUPPLY_ID}`);

    const summary = page.getByRole("region", { name: "Último mes publicado" });
    const card = summary.getByRole("region", { name: "De la energía que te tocó" });
    const totals = summary.getByRole("list", { name: "Totales del periodo" });
    await expect(card).toBeVisible();
    await expect(totals.getByRole("listitem")).toHaveCount(4);
    await expect(totals.getByText(/^Estimado con un precio de/)).toBeVisible();
    await stabilizePage(page);

    const pageWidths = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      document: document.documentElement.scrollWidth,
    }));
    expect(pageWidths.document, "the page scrolls sideways").toBeLessThanOrEqual(pageWidths.viewport);

    for (const [name, box] of [
      ["the card", await card.boundingBox()],
      ...(await Promise.all((await totals.getByRole("listitem").all()).map(async (tile, index) => [`tile ${index + 1}`, await tile.boundingBox()] as const))),
    ] as const) {
      expect(box!.x, `${name} starts off-screen`).toBeGreaterThanOrEqual(0);
      expect(box!.x + box!.width, `${name} is wider than the viewport`).toBeLessThanOrEqual(390);
    }
    for (const tile of await totals.getByRole("listitem").all()) {
      const widths = await tile.evaluate((node) => ({ scroll: node.scrollWidth, client: node.clientWidth, text: node.textContent }));
      expect(widths.scroll, `"${widths.text}" overflows its tile`).toBeLessThanOrEqual(widths.client);
    }
  });
});

/**
 * #250, #361. The evolution charts over the longest daily period: 62 days.
 * Below sm they are rows, one per day: neither the page nor a chart scrolls
 * sideways, and no row's content is wider than the row. From sm up, at the
 * narrowest width, each chart keeps the width its slots need and scrolls
 * inside the card, and the x-axis labels that are drawn do not overlap, which
 * the axis thins them for. Measured, not captured: the risks are a box
 * overflowing and two labels colliding, and jsdom lays out neither.
 */
test.describe("#250, #361: the historical analysis evolution charts", () => {
  async function openSixtyTwoDays(page: Page) {
    await injectAuthToken(page);
    await seedActiveCommunity(page, FIXED_MEMBER_USER.id);
    await mockAllApiRoutes(page, FIXED_MEMBER_USER);
    // Registered after mockAllApiRoutes so it wins for this path only: every
    // day of July and August, the period asked for below.
    const sixtyTwoDays = memberDailySeries("2026/07/01", 62);
    await page.route(
      (url) => /\/memberships\/[^/]+\/consumption\/daily$/.test(url.pathname),
      (route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(sixtyTwoDays) }),
    );
    await page.goto("/historical-analysis?period=custom&from=2026-07-01&to=2026-08-31");

    const card = page.getByRole("region", { name: "Tu energía día a día" });
    await expect(card).toBeVisible();
    await expect(card.getByText("Del 1 de julio al 31 de agosto de 2026: 62 de 62 días con datos.")).toBeVisible();
    return card;
  }

  test("UI-HIS-025 at 390px 62 daily slots are 62 rows per chart, nothing scrolls sideways, and no row overflows", async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "mobile", "The budget is a 390px viewport.");

    const card = await openSixtyTwoDays(page);
    const energyRows = card.getByRole("list", { name: "Tu energía por día" }).getByRole("button");
    const savingsRows = card.getByRole("list", { name: "Tu ahorro estimado por día" }).getByRole("listitem");
    await expect(energyRows).toHaveCount(62);
    await expect(savingsRows).toHaveCount(62);
    await expect(card.locator("svg.apexcharts-svg")).toHaveCount(0);
    await stabilizePage(page);

    const pageWidths = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      document: document.documentElement.scrollWidth,
    }));
    expect(pageWidths.document, "the page scrolls sideways").toBeLessThanOrEqual(pageWidths.viewport);
    const cardBox = await card.boundingBox();
    expect(cardBox!.x, "the card starts off-screen").toBeGreaterThanOrEqual(0);
    expect(cardBox!.x + cardBox!.width, "the card is wider than the viewport").toBeLessThanOrEqual(390);

    const scrollers = await card.evaluate((region) =>
      [region, ...region.querySelectorAll("*")]
        .filter((node) => node.scrollWidth > node.clientWidth && ["auto", "scroll"].includes(getComputedStyle(node).overflowX))
        .map((node) => node.outerHTML.slice(0, 80)),
    );
    expect(scrollers, "something in the card scrolls sideways").toEqual([]);

    for (const [name, rows] of [
      ["energy", energyRows],
      ["savings", savingsRows],
    ] as const) {
      const boxes = await rows.evaluateAll((items) =>
        items.map((item) => {
          const box = item.getBoundingClientRect();
          const children = [...item.querySelectorAll("*")].map((child) => child.getBoundingClientRect());
          // A label or a figure wider than its own box spills over its neighbour without leaving the row.
          const spilling = [...item.querySelectorAll("*")]
            .filter((child) => child.clientWidth > 0 && child.scrollWidth > child.clientWidth + 1)
            .map((child) => `"${child.textContent}" (${child.scrollWidth}px in ${child.clientWidth}px)`);
          return {
            spilling,
            name: item.getAttribute("aria-label"),
            left: box.left,
            right: box.right,
            scroll: item.scrollWidth,
            client: item.clientWidth,
            widest: Math.max(...children.map((child) => child.right)),
          };
        }),
      );
      for (const box of boxes) {
        expect(box.left, `${name} row "${box.name}" starts outside the card`).toBeGreaterThanOrEqual(cardBox!.x);
        expect(box.right, `${name} row "${box.name}" ends outside the card`).toBeLessThanOrEqual(cardBox!.x + cardBox!.width);
        expect(box.scroll, `${name} row "${box.name}"'s content is wider than the row (${box.scroll}px)`).toBeLessThanOrEqual(box.client);
        expect(box.widest, `${name} row "${box.name}" draws past its right edge`).toBeLessThanOrEqual(box.right + 0.5);
        expect(box.spilling, `${name} row "${box.name}" has content wider than its box`).toEqual([]);
      }
    }
  });

  test("UI-HIS-018 at 600px 62 daily slots scroll inside the card, the page never scrolls sideways, and no axis labels overlap", async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "The budget is the narrowest width the charts are drawn at: sm, 600px.");
    await page.setViewportSize({ width: 600, height: 900 });

    const card = await openSixtyTwoDays(page);
    // Structural: ApexCharts' SVG has no role or name of its own.
    await expect(card.locator("svg.apexcharts-svg")).toHaveCount(2);
    await stabilizePage(page);

    const pageWidths = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      document: document.documentElement.scrollWidth,
    }));
    expect(pageWidths.document, "the page scrolls sideways").toBeLessThanOrEqual(pageWidths.viewport);
    const cardBox = await card.boundingBox();
    expect(cardBox!.x, "the card starts off-screen").toBeGreaterThanOrEqual(0);
    expect(cardBox!.x + cardBox!.width, "the card is wider than the viewport").toBeLessThanOrEqual(600);

    // Structural: each chart's scroll container is its canvas's nearest scrolling
    // ancestor, and its x-axis labels are ApexCharts' text elements.
    const charts = await card.evaluate((region) =>
      [...region.querySelectorAll(".apexcharts-canvas")].map((canvas) => {
        let scroller = canvas.parentElement;
        while (scroller && getComputedStyle(scroller).overflowX !== "auto") scroller = scroller.parentElement;
        const labels = [...canvas.querySelectorAll(".apexcharts-xaxis-label")]
          .filter((label) => (label.textContent ?? "").trim() !== "")
          .map((label) => {
            const box = label.getBoundingClientRect();
            return { text: label.textContent ?? "", left: box.left, right: box.right };
          })
          .sort((a, b) => a.left - b.left);
        return { scroll: scroller?.scrollWidth ?? 0, client: scroller?.clientWidth ?? 0, labels };
      }),
    );
    expect(charts).toHaveLength(2);
    for (const [index, chart] of charts.entries()) {
      const name = index === 0 ? "the energy chart" : "the savings chart";
      expect(chart.scroll, `${name} keeps its width and scrolls inside the card`).toBeGreaterThan(chart.client);
      expect(chart.client, `${name}'s scroller fits the card`).toBeLessThanOrEqual(cardBox!.width);
      expect(chart.labels.length, `${name} draws its axis labels`).toBeGreaterThan(10);
      for (let i = 1; i < chart.labels.length; i++) {
        const [previous, next] = [chart.labels[i - 1], chart.labels[i]];
        const overlap = previous.right - next.left;
        expect(overlap, `${name}: "${previous.text}" overlaps "${next.text}" by ${overlap.toFixed(1)}px`).toBeLessThanOrEqual(0);
      }
    }
  });
});

/**
 * #251. The data table at phone width, over the longest daily period: 62 days
 * with "Ver todos" open. Below sm each row is a card; every card, the totals
 * included, stays within the viewport and holds its own content, and the page
 * never scrolls sideways. Measured, not captured: the risk is a value that
 * does not wrap pushing a card past the screen, which jsdom cannot lay out.
 */
test.describe("#251: the historical analysis data table", () => {
  test("UI-HIS-021 at 390px the 62 row cards and the totals fit, and the page never scrolls sideways", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "mobile", "The budget is a 390px viewport.");

    await injectAuthToken(page);
    await seedActiveCommunity(page, FIXED_MEMBER_USER.id);
    await mockAllApiRoutes(page, FIXED_MEMBER_USER);
    // Registered after mockAllApiRoutes so it wins for this path only.
    const sixtyTwoDays = memberDailySeries("2026/07/01", 62);
    await page.route(
      (url) => /\/memberships\/[^/]+\/consumption\/daily$/.test(url.pathname),
      (route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(sixtyTwoDays) }),
    );
    await page.goto("/historical-analysis?period=custom&from=2026-07-01&to=2026-08-31");

    const region = page.getByRole("region", { name: "Tus datos" });
    await region.getByRole("button", { name: "Ver todos" }).click();
    const cards = region.getByRole("list", { name: /^Tus datos:/ }).getByRole("listitem");
    await expect(cards).toHaveCount(62 + 1);
    await expect(cards.last()).toHaveAccessibleName("Total del periodo");
    await stabilizePage(page);

    const pageWidths = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      document: document.documentElement.scrollWidth,
    }));
    expect(pageWidths.document, "the page scrolls sideways").toBeLessThanOrEqual(pageWidths.viewport);
    const boxes = await cards.evaluateAll((items) =>
      items.map((item) => {
        const box = item.getBoundingClientRect();
        return { name: item.getAttribute("aria-label"), left: box.left, right: box.right, scroll: item.scrollWidth, client: item.clientWidth };
      }),
    );
    for (const box of boxes) {
      expect(box.left, `${box.name} starts off-screen`).toBeGreaterThanOrEqual(0);
      expect(box.right, `${box.name} is wider than the viewport`).toBeLessThanOrEqual(390);
      expect(box.scroll, `${box.name}'s content is wider than the card (${box.scroll}px)`).toBeLessThanOrEqual(box.client);
    }
  });
});

/**
 * #378. The evolution charts of a single day, hour by hour: 24 slots. Below
 * sm they are rows, one per hour, and nothing scrolls sideways. At sm, the
 * narrowest width the charts are drawn at, each chart fits or scrolls inside
 * the card, and the x-axis labels that are drawn do not overlap, which the
 * axis thins them for. The width is the theme's own sm breakpoint, the one
 * the card switches at, never a number of this test's. Measured, not
 * captured: jsdom lays out neither a box nor a label.
 */
test.describe("#378: the historical analysis evolution charts, hour by hour", () => {
  async function openOneDay(page: Page) {
    await injectAuthToken(page);
    await seedActiveCommunity(page, FIXED_MEMBER_USER.id);
    await mockAllApiRoutes(page, FIXED_MEMBER_USER);
    // Registered after mockAllApiRoutes so it wins for this path only: the
    // 24 hours of 5 August 2026, in the anchor month, the period asked for below.
    const hours = memberHourlySeries("2026-08-05", "+02:00");
    await page.route(
      (url) => /\/memberships\/[^/]+\/consumption\/hourly$/.test(url.pathname),
      (route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(hours) }),
    );
    await page.goto("/historical-analysis?period=custom&from=2026-08-05&to=2026-08-05");

    const card = page.getByRole("region", { name: "Tu energía hora a hora" });
    await expect(card).toBeVisible();
    await expect(card.getByText("5 de agosto de 2026: 24 de 24 horas con datos.")).toBeVisible();
    return card;
  }

  async function expectNoSidewaysPageScroll(page: Page) {
    const pageWidths = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      document: document.documentElement.scrollWidth,
    }));
    expect(pageWidths.document, "the page scrolls sideways").toBeLessThanOrEqual(pageWidths.viewport);
  }

  test("UI-HIS-025 AC7 -- at 390px 24 hourly slots are 24 rows per chart, nothing scrolls sideways, and no row overflows", async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "mobile", "The budget is a 390px viewport.");

    const card = await openOneDay(page);
    const energyRows = card.getByRole("list", { name: "Tu energía por hora" }).getByRole("button");
    const savingsRows = card.getByRole("list", { name: "Tu ahorro estimado por hora" }).getByRole("listitem");
    await expect(energyRows).toHaveCount(24);
    await expect(savingsRows).toHaveCount(24);
    await expect(card.locator("svg.apexcharts-svg")).toHaveCount(0);
    await stabilizePage(page);

    await expectNoSidewaysPageScroll(page);
    const cardBox = await card.boundingBox();
    expect(cardBox!.x, "the card starts off-screen").toBeGreaterThanOrEqual(0);
    expect(cardBox!.x + cardBox!.width, "the card is wider than the viewport").toBeLessThanOrEqual(390);
    const scrollers = await card.evaluate((region) =>
      [region, ...region.querySelectorAll("*")]
        .filter((node) => node.scrollWidth > node.clientWidth && ["auto", "scroll"].includes(getComputedStyle(node).overflowX))
        .map((node) => node.outerHTML.slice(0, 80)),
    );
    expect(scrollers, "something in the card scrolls sideways").toEqual([]);

    for (const [name, rows] of [
      ["energy", energyRows],
      ["savings", savingsRows],
    ] as const) {
      const boxes = await rows.evaluateAll((items) =>
        items.map((item) => {
          const box = item.getBoundingClientRect();
          return {
            name: item.getAttribute("aria-label"),
            left: box.left,
            right: box.right,
            scroll: item.scrollWidth,
            client: item.clientWidth,
            widest: Math.max(...[...item.querySelectorAll("*")].map((child) => child.getBoundingClientRect().right)),
            spilling: [...item.querySelectorAll("*")]
              .filter((child) => child.clientWidth > 0 && child.scrollWidth > child.clientWidth + 1)
              .map((child) => `"${child.textContent}" (${child.scrollWidth}px in ${child.clientWidth}px)`),
          };
        }),
      );
      for (const box of boxes) {
        expect(box.left, `${name} row "${box.name}" starts outside the card`).toBeGreaterThanOrEqual(cardBox!.x);
        expect(box.right, `${name} row "${box.name}" ends outside the card`).toBeLessThanOrEqual(cardBox!.x + cardBox!.width);
        expect(box.scroll, `${name} row "${box.name}"'s content is wider than the row (${box.scroll}px)`).toBeLessThanOrEqual(box.client);
        expect(box.widest, `${name} row "${box.name}" draws past its right edge`).toBeLessThanOrEqual(box.right + 0.5);
        expect(box.spilling, `${name} row "${box.name}" has content wider than its box`).toEqual([]);
      }
    }
  });

  test("UI-HIS-018 AC7 -- at the sm breakpoint 24 hourly slots fit or scroll inside the card, the page never scrolls sideways, and no axis labels overlap", async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "The budget is the narrowest width the charts are drawn at: the theme's sm breakpoint.");
    const narrowestChartWidth = theme.breakpoints.values.sm;
    await page.setViewportSize({ width: narrowestChartWidth, height: 900 });

    const card = await openOneDay(page);
    // Structural: ApexCharts' SVG has no role or name of its own.
    await expect(card.locator("svg.apexcharts-svg")).toHaveCount(2);
    await stabilizePage(page);

    await expectNoSidewaysPageScroll(page);
    const cardBox = await card.boundingBox();
    expect(cardBox!.x, "the card starts off-screen").toBeGreaterThanOrEqual(0);
    expect(cardBox!.x + cardBox!.width, "the card is wider than the viewport").toBeLessThanOrEqual(narrowestChartWidth);

    // Structural: each chart's scroll container is its canvas's nearest scrolling
    // ancestor, and its x-axis labels are ApexCharts' text elements.
    const charts = await card.evaluate((region) =>
      [...region.querySelectorAll(".apexcharts-canvas")].map((canvas) => {
        let scroller = canvas.parentElement;
        while (scroller && getComputedStyle(scroller).overflowX !== "auto") scroller = scroller.parentElement;
        const labels = [...canvas.querySelectorAll(".apexcharts-xaxis-label")]
          .filter((label) => (label.textContent ?? "").trim() !== "")
          .map((label) => {
            const box = label.getBoundingClientRect();
            return { text: label.textContent ?? "", left: box.left, right: box.right };
          })
          .sort((a, b) => a.left - b.left);
        return { client: scroller?.clientWidth ?? 0, labels };
      }),
    );
    expect(charts).toHaveLength(2);
    for (const [index, chart] of charts.entries()) {
      const name = index === 0 ? "the energy chart" : "the savings chart";
      expect(chart.client, `${name}'s scroller fits the card`).toBeLessThanOrEqual(cardBox!.width);
      expect(chart.labels.length, `${name} draws its axis labels`).toBeGreaterThanOrEqual(10);
      for (let i = 1; i < chart.labels.length; i++) {
        const [previous, next] = [chart.labels[i - 1], chart.labels[i]];
        const overlap = previous.right - next.left;
        expect(overlap, `${name}: "${previous.text}" overlaps "${next.text}" by ${overlap.toFixed(1)}px`).toBeLessThanOrEqual(0);
      }
    }
  });
});

test.describe("#369: the add-supply picker on the shared overlay", () => {
  test("UI-OVL-007 at 390x844 the picker scrolls as one body, and its search stays visible after the list is scrolled", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "mobile", "The bottom sheet at 390x844 is the subject.");

    // More supplies than fit in the sheet, so the body has something to scroll.
    const manySupplies: SupplyResponse[] = Array.from({ length: 30 }, (_, index) => ({
      ...FIXED_SUPPLY,
      id: `supply-picker-${index + 1}`,
      name: `Vivienda ${index + 1}`,
      code: `ES00314069123456${String(index + 1).padStart(2, "0")}JN0F`,
    }));
    await injectAuthToken(page);
    await seedActiveCommunity(page, FIXED_COMMUNITY_ADMIN_USER.id);
    await mockAllApiRoutes(page, FIXED_COMMUNITY_ADMIN_USER);
    await mockSharingAgreementsPlantRoutes(page, FIXED_SHARING_AGREEMENTS);
    await mockSharingAgreementDetailRoutes(page, DRAFT_AGREEMENT.id, DRAFT_AGREEMENT, FIXED_COEFFICIENTS_EMPTY, 200);
    // Registered last, so it wins for the community's listing the picker reads.
    await page.route(
      (url) => url.pathname === `/api/v1/communities/${FIXED_COMMUNITY_ID}/supplies`,
      (route) =>
        route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ ...PAGED_SUPPLIES, items: manySupplies, totalElements: manySupplies.length }),
        }),
    );

    await navigateToSharingAgreementDetail(page, DRAFT_AGREEMENT.name);
    await page.getByRole("button", { name: "Editar a mano" }).click();
    await page.getByRole("button", { name: "Añadir suministro" }).click();
    const dialog = page.getByRole("dialog", { name: "Añadir suministros" });
    // The long list, not the shared fixture: a budget over the wrong rows proves nothing.
    await expect(dialog.getByText("Vivienda 30")).toBeAttached();

    // Every element inside the sheet that actually scrolls; the overlay body must be the only one.
    const scrollers = await dialog.evaluate((paper) =>
      [...paper.querySelectorAll<HTMLElement>("*")]
        .filter((element) => {
          const { overflowY } = getComputedStyle(element);
          return (overflowY === "auto" || overflowY === "scroll") && element.scrollHeight > element.clientHeight;
        })
        .map((element) => element.className),
    );
    expect(scrollers, `scrolling elements: ${scrollers.join(" | ")}`).toHaveLength(1);

    await dialog.getByText("Vivienda 30").scrollIntoViewIfNeeded();
    await stabilizePage(page);
    const search = dialog.getByPlaceholder("Buscar por nombre o CUPS");
    await expect(search).toBeInViewport();
    // Visible means on top, not merely in the viewport: the list must not cover it.
    const onTop = await search.evaluate((input) => {
      const box = input.getBoundingClientRect();
      const hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
      return hit === input || input.contains(hit);
    });
    expect(onTop, "the search field is covered after scrolling the list").toBe(true);
  });
});

/**
 * #415: every authenticated page is one column on the shared page root
 * (UI-LAY-001, UI-LAY-002). Measured against the main region, so a change to
 * what a panel holds cannot invalidate it.
 *
 * Every laid-out child of the page's root must span its content box: a cap on
 * the root moves both edges, and a cap on a page-level panel or a section
 * wrapper pulls that child's edges in, even while an uncapped sibling such as
 * the breadcrumb still reaches the edge. So both the outermost and the
 * innermost child edges are measured. Hidden live regions (absolutely
 * positioned, or one pixel wide) are not content and are left out.
 */
test.describe("#415: pages fill the main content area on the shared page root", () => {
  type Edges = {
    mainLeft: number;
    mainRight: number;
    mainWidth: number;
    rootWidth: number;
    padLeft: number;
    padRight: number;
    /** The outermost child edges. */
    left: number;
    right: number;
    /** The innermost child edges: equal to the outermost when every child spans the root. */
    innerLeft: number;
    innerRight: number;
  };

  const EDGE_TOLERANCE = 1;

  async function measureEdges(page: Page): Promise<Edges> {
    const heading = page.getByRole("main").getByRole("heading", { level: 1 });
    await expect(heading).toBeVisible();
    return heading.evaluate((h1) => {
      // Structural: the page's root is the main region's child that holds the
      // page's heading (as in the #211 test above); it has no role or name.
      let root: HTMLElement = h1 as HTMLElement;
      while (root.parentElement && root.parentElement.id !== "main-content") root = root.parentElement;
      const main = root.parentElement as HTMLElement;
      const mainRect = main.getBoundingClientRect();
      const style = getComputedStyle(root);
      const children = [...root.children].filter((child) => {
        const rect = child.getBoundingClientRect();
        const position = getComputedStyle(child).position;
        return rect.width > 1 && rect.height > 1 && position !== "absolute" && position !== "fixed";
      });
      const rects = children.map((child) => child.getBoundingClientRect());
      return {
        mainLeft: mainRect.left,
        mainRight: mainRect.right,
        mainWidth: mainRect.width,
        rootWidth: root.getBoundingClientRect().width,
        padLeft: parseFloat(style.paddingLeft),
        padRight: parseFloat(style.paddingRight),
        left: Math.min(...rects.map((rect) => rect.left)),
        right: Math.max(...rects.map((rect) => rect.right)),
        innerLeft: Math.max(...rects.map((rect) => rect.left)),
        innerRight: Math.min(...rects.map((rect) => rect.right)),
      };
    });
  }

  /** The seven pages #415 moved onto the shared root, each opened with the persona that reaches it. */
  const FULL_WIDTH_PAGES: { name: string; open: (page: Page) => Promise<void> }[] = [
    {
      name: "/home/member",
      open: async (page) => {
        await injectAuthToken(page);
        await seedActiveCommunity(page, FIXED_MEMBER_USER.id);
        await mockAllApiRoutes(page, FIXED_MEMBER_USER);
        await mockMemberHome(page, FIXED_MEMBER_USER);
        await page.goto("/home/member");
        await expect(page.getByText("Datos de agosto de 2026")).toBeVisible();
      },
    },
    {
      name: "/home/management",
      open: async (page) => {
        await injectAuthToken(page);
        await seedActiveCommunity(page, FIXED_COMMUNITY_ADMIN_USER.id);
        await mockAllApiRoutes(page, FIXED_COMMUNITY_ADMIN_USER);
        await mockManagementHome(page, FIXED_COMMUNITY_ADMIN_USER, {
          plants: [FIXED_PLANT],
          agreementsByPlant: { [FIXED_PLANT.id]: [MANAGEMENT_PUBLISHED_AGREEMENT] },
        });
        await page.goto("/home/management");
        await expect(page.getByRole("region", { name: "Acuerdos de reparto" })).toBeVisible();
      },
    },
    {
      name: "/community-analysis",
      open: async (page) => {
        await freezeClock(page);
        await injectAuthToken(page);
        await seedActiveCommunity(page, FIXED_MEMBER_USER.id);
        await mockAllApiRoutes(page, FIXED_MEMBER_USER);
        await mockCommunityEnergy(page, { anchor: COMMUNITY_ENERGY_METRICS, period: COMMUNITY_ENERGY_METRICS, daily: COMMUNITY_DAILY_SERIES });
        await page.goto("/community-analysis");
        await expect(page.getByRole("heading", { name: "Datos de agosto de 2026" })).toBeVisible();
      },
    },
    {
      name: "/historical-analysis",
      open: async (page) => {
        await freezeClock(page);
        await injectAuthToken(page);
        await seedActiveCommunity(page, FIXED_MEMBER_USER.id);
        await mockAllApiRoutes(page, FIXED_MEMBER_USER);
        await mockHistoricalMembership(page, FIXED_MEMBER_USER, { anchor: MEMBER_ENERGY_METRICS, period: MEMBER_ENERGY_METRICS });
        await page.goto("/historical-analysis");
        await expect(page.getByRole("heading", { name: "Datos de agosto de 2026" })).toBeVisible();
      },
    },
    {
      name: "/integrations",
      open: async (page) => {
        await injectAuthToken(page);
        await seedActiveCommunity(page, FIXED_COMMUNITY_ADMIN_USER.id);
        await mockAllApiRoutes(page, FIXED_COMMUNITY_ADMIN_USER);
        await mockCommunityManagementRoutes(page);
        await page.goto("/integrations");
        await expect(page.getByRole("textbox", { name: "Usuario" }).first()).toBeVisible();
      },
    },
    {
      name: "/platform",
      open: async (page) => {
        await injectAuthToken(page);
        await mockAllApiRoutes(page, FIXED_PLATFORM_ADMIN_USER);
        await page.route(
          (url) => url.href.includes("/api/v1/communities") && !url.href.includes("/supplies"),
          (route: Route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(DASHBOARD_COMMUNITIES) }),
        );
        await page.goto("/platform");
        await expect(page.getByText("Requiere atención")).toBeVisible();
      },
    },
    {
      name: "/no-community",
      open: async (page) => {
        await injectAuthToken(page);
        await mockAllApiRoutes(page, FIXED_NO_COMMUNITY_USER);
        await page.goto("/no-community");
      },
    },
  ];

  /** Asserts that every child edge lies within the tolerance of the expected one. */
  function expectEdges(edges: Edges, expected: { left: number; right: number }, what: string) {
    for (const [name, value, target] of [
      ["outermost left", edges.left, expected.left],
      ["innermost left", edges.innerLeft, expected.left],
      ["outermost right", edges.right, expected.right],
      ["innermost right", edges.innerRight, expected.right],
    ] as const) {
      expect(Math.abs(value - target), `${what}: ${name} edge at ${value}, expected ${target}`).toBeLessThanOrEqual(EDGE_TOLERANCE);
    }
  }

  for (const fullWidthPage of FULL_WIDTH_PAGES) {
    // At the desktop project's 1440px the main area is narrower than some of
    // the caps #415 removed, which then never bite: measured at the 2560px the
    // issue reports, where the empty band was half the screen.
    test(`UI-LAY-001 ${fullWidthPage.name} fills the main content area on a wide desktop`, async ({ page }, testInfo) => {
      test.skip(testInfo.project.name !== "desktop", "AC1 is specified against a desktop viewport.");

      await page.setViewportSize({ width: 2560, height: 900 });
      await fullWidthPage.open(page);
      await stabilizePage(page);
      const edges = await measureEdges(page);

      expect(Math.abs(edges.rootWidth - edges.mainWidth), `${fullWidthPage.name} root width`).toBeLessThanOrEqual(EDGE_TOLERANCE);
      expectEdges(edges, { left: edges.mainLeft + edges.padLeft, right: edges.mainRight - edges.padRight }, fullWidthPage.name);
    });

    // The plant list is the reference: the list and detail pages have used the
    // shared root's block since before #415. It is opened in a second tab of the
    // same context, measured after the page under test, so the two personas'
    // sessions never overlap a measurement.
    test(`UI-LAY-002 ${fullWidthPage.name} has the same content edges as /plants`, async ({ page, context }) => {
      await fullWidthPage.open(page);
      await stabilizePage(page);
      const edges = await measureEdges(page);

      const plants = await context.newPage();
      await injectAuthToken(plants);
      await seedActiveCommunity(plants, FIXED_COMMUNITY_ADMIN_USER.id);
      await mockAllApiRoutes(plants, FIXED_COMMUNITY_ADMIN_USER);
      await mockSharingAgreementsPlantRoutes(plants, FIXED_SHARING_AGREEMENTS);
      await plants.goto("/plants");
      await stabilizePage(plants);
      const reference = await measureEdges(plants);
      await plants.close();

      expectEdges(reference, { left: reference.left, right: reference.right }, "/plants");
      expectEdges(edges, { left: reference.left, right: reference.right }, `${fullWidthPage.name} against /plants`);
    });
  }

  for (const [path, field] of [
    ["/profile", "Nombre completo"],
    ["/change-password", "Contraseña actual"],
  ] as const) {
    test(`UI-LAY-001 ${path} keeps its single form panel narrower than the main area`, async ({ page }, testInfo) => {
      test.skip(testInfo.project.name !== "desktop", "The panel is capped only where the main area is wider than it.");

      await injectAuthToken(page);
      await seedActiveCommunity(page, FIXED_MEMBER_USER.id);
      await mockAllApiRoutes(page, FIXED_MEMBER_USER);
      await page.goto(path);
      await stabilizePage(page);
      const edges = await measureEdges(page);

      // Structural: the form panel is the MUI Paper around the form's first field; it has no role or name.
      const panelWidth = await page
        .getByRole("main")
        .getByLabel(field)
        .evaluate((input) => (input.closest(".MuiPaper-root") as HTMLElement).getBoundingClientRect().width);
      expect(panelWidth, `${path} form panel`).toBeLessThan(edges.right - edges.left - EDGE_TOLERANCE);
    });
  }
});

test.describe("#416: a value never editable from its screen", () => {
  /** A token as getComputedStyle reports it: "rgb(r, g, b)". */
  const rgb = (hex: string) => `rgb(${[1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16)).join(", ")})`;

  // The fill and the label colour are below the screenshot threshold
  // (profile-page.png does not change with them), and Vitest reads declared
  // styles without the cascade, so only a real browser shows the opt-out beats
  // MUI's filled hover and focus fill and the theme's focused label colour.
  test("UI-FRM-003 the profile's name is a filled field whose fill, label and caret hold on hover and focus, with an inset ring on focus", async ({
    page,
  }) => {
    await injectAuthToken(page);
    await seedActiveCommunity(page, FIXED_MEMBER_USER.id);
    await mockAllApiRoutes(page, FIXED_MEMBER_USER);
    await page.goto("/profile");

    const name = page.getByRole("textbox", { name: "Nombre completo" });
    const email = page.getByRole("textbox", { name: "Email" });
    // The served user, not an empty field: an unloaded page would measure nothing real.
    await expect(name).toHaveValue(FIXED_MEMBER_USER.fullName);
    await stabilizePage(page);

    // Structural: the fill, the underline and the label are painted by MUI's
    // input root, its pseudo-elements and its label, none of which has a role or name.
    const styles = (input: typeof name) =>
      input.evaluate((element) => {
        const root = element.closest(".MuiInputBase-root");
        const label = element.closest(".MuiFormControl-root")?.querySelector("label");
        if (!root || !label) throw new Error("not a labelled MUI input");
        const underline = (pseudo: "::before" | "::after") => {
          const style = getComputedStyle(root, pseudo);
          return style.borderBottomStyle === "none" || style.borderBottomWidth === "0px" ? "none" : style.borderBottom;
        };
        return {
          filled: root.classList.contains("MuiFilledInput-root"),
          background: getComputedStyle(root).backgroundColor,
          caret: getComputedStyle(element).caretColor,
          shadow: getComputedStyle(root).boxShadow,
          underline: [underline("::before"), underline("::after")],
          label: getComputedStyle(label).color,
        };
      });
    const fill = rgb(colors.background.readOnly);
    const labelColour = rgb(colors.secondary.main);

    await page.mouse.move(0, 0);
    const atRest = await styles(name);
    expect(atRest.filled).toBe(true);
    expect(atRest.background).toBe(fill);
    expect(atRest.caret).toBe("rgba(0, 0, 0, 0)");
    expect(atRest.underline).toEqual(["none", "none"]);
    expect(atRest.label).toBe(labelColour);

    await name.hover();
    const hovered = await styles(name);
    expect(hovered.background).toBe(fill);
    expect(hovered.underline).toEqual(["none", "none"]);

    await page.mouse.move(0, 0);
    await name.focus();
    const focused = await styles(name);
    expect(focused.background).toBe(fill);
    expect(focused.caret).toBe("rgba(0, 0, 0, 0)");
    expect(focused.underline).toEqual(["none", "none"]);
    expect(focused.shadow).toBe(`${labelColour} 0px 0px 0px 2px inset`);
    expect(focused.label).toBe(labelColour);

    expect((await styles(email)).background).not.toBe(rgb(colors.background.readOnly));
  });
});

test.describe("#418: the observed sharing headers at 390px", () => {
  const cases = [
    {
      page: "the plant's",
      path: `/plants/${FIXED_PLANT_ID}/sharing-agreements/observed`,
      values: ["Del 1 abr 2023 al 31 oct 2026", "5 de 6"],
      oneLine: ["5 de 6"],
    },
    {
      page: "an agreement's",
      path: `/plants/${FIXED_PLANT_ID}/sharing-agreements/observed/${PUBLISHED_AGREEMENT.id}`,
      values: ["10/02/2025", "Entre el 26/02/2025 y el 04/03/2025"],
      oneLine: ["10/02/2025"],
    },
  ];

  for (const { page: name, path, values, oneLine } of cases) {
    test(`${name} page wraps its fact values instead of cutting them`, async ({ page }, testInfo) => {
      test.skip(testInfo.project.name !== "mobile", "The strip holds two facts on a line only below sm: the 390px viewport.");
      await injectAuthToken(page);
      await seedActiveCommunity(page, FIXED_COMMUNITY_ADMIN_USER.id);
      await mockAllApiRoutes(page, FIXED_COMMUNITY_ADMIN_USER);
      await mockPlantDetailRoutes(page, FIXED_COMMUNITY_ADMIN_USER);
      await mockObservedSharingRoutes(
        page,
        FIXED_PLANT_OBSERVATION,
        { [PUBLISHED_AGREEMENT.id]: FIXED_AGREEMENT_OBSERVATION },
        FIXED_COMMUNITY_ADMIN_USER,
      );
      await page.goto(path);

      const header = page.getByTestId("detail-header");
      for (const value of values) {
        const cell = header.getByText(value, { exact: true });
        await expect(cell).toBeVisible();
        // Clipped text is wider than its box; a wrapped value is not.
        const clipped = await cell.evaluate((element) => element.scrollWidth > element.clientWidth);
        expect(clipped, `"${value}" is cut`).toBe(false);
      }
      // A short value keeps one line: wrapping breaks between words, never inside one.
      for (const value of oneLine) {
        const lines = await header
          .getByText(value, { exact: true })
          .evaluate((element) => Math.round(element.getBoundingClientRect().height / parseFloat(getComputedStyle(element).lineHeight)));
        expect(lines, `"${value}" spreads over ${lines} lines`).toBe(1);
      }
      // Nothing in the strip is pushed past the header's edge, the toggle included.
      const headerBox = await header.boundingBox();
      const toggleBox = await header.getByRole("button", { name: /^Ver \d+ datos? más$/ }).boundingBox();
      expect(toggleBox!.x + toggleBox!.width, "the toggle sticks out of the header").toBeLessThanOrEqual(
        headerBox!.x + headerBox!.width,
      );
      const sideways = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
      expect(sideways, "the page scrolls sideways").toBe(false);
    });
  }
});

test.describe("#418: the observed sharing filters sit inside their panel", () => {
  test("the supply rows' filter keeps the panel's 16px inset (#449)", async ({ page }) => {
    await injectAuthToken(page);
    await seedActiveCommunity(page, FIXED_COMMUNITY_ADMIN_USER.id);
    await mockAllApiRoutes(page, FIXED_COMMUNITY_ADMIN_USER);
    await mockPlantDetailRoutes(page, FIXED_COMMUNITY_ADMIN_USER);
    await mockObservedSharingRoutes(
      page,
      FIXED_PLANT_OBSERVATION,
      { [PUBLISHED_AGREEMENT.id]: FIXED_AGREEMENT_OBSERVATION },
      FIXED_COMMUNITY_ADMIN_USER,
    );
    await page.goto(`/plants/${FIXED_PLANT_ID}/sharing-agreements/observed/${PUBLISHED_AGREEMENT.id}`);

    // The "Estado" select from LIST_TABLE_MIN_WIDTH up, the "Filtros" button below it.
    const control = page.getByRole("combobox", { name: "Estado" }).or(page.getByRole("button", { name: /^Filtros/ }));
    await expect(control).toBeVisible();
    // The list panel has no role or name: it is the control's nearest MUI Paper ancestor.
    const inset = await control.evaluate((element) => {
      const panel = element.closest(".MuiPaper-root")!.getBoundingClientRect();
      const box = element.getBoundingClientRect();
      return { left: box.left - panel.left, top: box.top - panel.top };
    });
    expect(inset.left, "the filter touches the panel's left edge").toBeGreaterThanOrEqual(16);
    expect(inset.top, "the filter touches the panel's top edge").toBeGreaterThanOrEqual(16);
  });
});
