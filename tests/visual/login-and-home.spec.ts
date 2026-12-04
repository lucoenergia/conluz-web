/**
 * Visual baselines — Unauthenticated login and the no-community landing screen, and what a
 * suspended person is told there and in the community switch (#480). The home views have their own
 * captures in home-views.spec.ts.
 *
 * Fixtures, route mocks and navigation helpers live in ./fixtures.
 */

import {
  test,
  expect,
  FIXED_MEMBER_SUSPENDED_ELSEWHERE_USER,
  FIXED_NO_COMMUNITY_USER,
  FIXED_SUSPENDED_USER,
  hideAppBar,
  injectAuthToken,
  LAYOUT_MAX_DIFF_PIXELS,
  mainRegion,
  mockAllApiRoutes,
  seedActiveCommunity,
  stabilizePage,
} from "./fixtures";

test.describe("Visual baselines", () => {
  test("login page", async ({ page }) => {
    // No token injection — unauthenticated render
    await page.goto("/login");
    await stabilizePage(page);

    // Full page on purpose: /login has no main landmark and no app bar, so the page is the content.
    await expect(page).toHaveScreenshot("login-page.png", { fullPage: true, maxDiffPixels: LAYOUT_MAX_DIFF_PIXELS });
  });

  // No-community fixture test: asserts that a user with no memberships and
  // isPlatformAdmin=false sees the /no-community screen (the correct expected behaviour).

  test("no-community page", async ({ page }) => {
    await injectAuthToken(page);
    await mockAllApiRoutes(page, FIXED_NO_COMMUNITY_USER);

    // Navigate directly — NoCommunityPage has no route guard, so it always renders.
    // The landing at "/" would send this caller here as well; opening the page
    // directly captures it without depending on that step.
    await page.goto("/no-community");
    await stabilizePage(page);

    // Layout subject: the main region, with the app bar masked (see mainRegion).
    await expect(page).toHaveScreenshot("no-community-page.png", await mainRegion(page));
  });

  // A suspended person's no-community screen (#480): one notice per
  // community that suspended them, each with its "Ver contacto" action -- under
  // the text below sm, to its right from sm up -- and a long community name to
  // wrap at 390 px -- the composition is what a pixel
  // change can break. What each says and what the action opens is asserted in
  // Vitest (NoCommunityPage.spec.tsx).
  test("no-community page with suspended memberships", async ({ page }) => {
    await injectAuthToken(page);
    await mockAllApiRoutes(page, FIXED_SUSPENDED_USER);

    await page.goto("/no-community");
    // Each notice and its action, before the capture: a user served without
    // the suspensions would make a plausible baseline.
    const main = page.getByRole("main");
    for (const { community } of FIXED_SUSPENDED_USER.suspendedMemberships) {
      await expect(main.getByText(`Tu acceso a ${community.name} está suspendido.`, { exact: false })).toBeVisible();
      await expect(main.getByRole("button", { name: `Ver contacto de ${community.name}` })).toBeVisible();
    }
    await stabilizePage(page);

    // Layout subject: the main region, with the app bar masked (see mainRegion).
    await expect(page).toHaveScreenshot("no-community-suspended.png", await mainRegion(page));
  });

  // The community switch of a member suspended elsewhere (#480): the switch
  // opens a list even with one active community, and the suspended community
  // is an item with its note and a visible "Ver contacto", wrapping inside the
  // menu at 390 px. That it
  // opens the contact and never selects the community is asserted in Vitest
  // (ScopeContext.spec.tsx).
  test("community switch with a suspended community", async ({ page }) => {
    await injectAuthToken(page);
    await seedActiveCommunity(page, FIXED_MEMBER_SUSPENDED_ELSEWHERE_USER.id);
    await mockAllApiRoutes(page, FIXED_MEMBER_SUSPENDED_ELSEWHERE_USER);

    await page.goto("/supply-points");
    await page.getByRole("button", { name: /Cambiar comunidad/ }).click();
    const menu = page.getByRole("menu");
    const [{ community }] = FIXED_MEMBER_SUSPENDED_ELSEWHERE_USER.suspendedMemberships;
    // The entry and its note, before the capture.
    const entry = menu.getByRole("menuitem", { name: `Ver contacto de ${community.name}` });
    await expect(entry).toBeVisible();
    await expect(entry.getByText("Si crees que es un error, contacta con quien gestiona tu comunidad.")).toBeVisible();
    await expect(entry.getByText("Ver contacto", { exact: true })).toBeVisible();
    await expect(menu.getByText("Tus comunidades")).toBeVisible();
    await stabilizePage(page);

    // Component subject: the menu, with the app bar hidden (see hideAppBar).
    await expect(menu).toHaveScreenshot("community-switch-suspended-menu.png", await hideAppBar(page));
  });
});
