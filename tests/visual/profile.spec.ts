import {
  test,
  expect,
  FIXED_MEMBER_USER,
  hideAppBar,
  injectAuthToken,
  mainRegion,
  mockAllApiRoutes,
  seedActiveCommunity,
  stabilizePage,
} from "./fixtures";

/**
 * The two screens that act on the caller themselves.
 *
 * Captured as a member: both are reachable by any authenticated caller -- they
 * take no id and carry no capability -- so the least-privileged persona is the
 * one that proves it. An admin capture would differ only in the chrome, which
 * belongs to the canaries.
 */

test.describe("Visual baselines", () => {
  test("profile page", async ({ page }) => {
    await injectAuthToken(page);
    await seedActiveCommunity(page, FIXED_MEMBER_USER.id);
    await mockAllApiRoutes(page, FIXED_MEMBER_USER);

    await page.goto("/profile");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await stabilizePage(page);

    // Layout subject: the main region, with the app bar hidden (see mainRegion).
    await expect(page).toHaveScreenshot("profile-page.png", await mainRegion(page));
  });

  // The deregistration confirmation (#483) as a bottom sheet at 390 px: three
  // sentences of consequences and the password field must fit above the
  // footer. What it says is asserted in Vitest (Profile.deregistration.spec.tsx).
  test("deregistration dialog", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "mobile", "From md up the confirmation is a centred dialog, not a bottom sheet.");
    await injectAuthToken(page);
    await seedActiveCommunity(page, FIXED_MEMBER_USER.id);
    await mockAllApiRoutes(page, FIXED_MEMBER_USER);

    await page.goto("/profile");
    await page.getByRole("button", { name: "Darme de baja de la plataforma" }).click();
    const dialog = page.getByRole("dialog", { name: "Darme de baja de la plataforma" });
    await expect(dialog.getByText(/^Dejarás de poder entrar en Conluz/)).toBeVisible();
    await expect(dialog.getByRole("button", { name: "Darme de baja" })).toBeDisabled();
    await stabilizePage(page);

    await expect(dialog).toHaveScreenshot("profile-deregistration-dialog.png", await hideAppBar(page));
  });

  test("change password page", async ({ page }) => {
    await injectAuthToken(page);
    await seedActiveCommunity(page, FIXED_MEMBER_USER.id);
    await mockAllApiRoutes(page, FIXED_MEMBER_USER);

    await page.goto("/change-password");
    await expect(page.getByRole("main")).toBeVisible();
    await stabilizePage(page);

    // Layout subject: the main region, with the app bar hidden (see mainRegion).
    await expect(page).toHaveScreenshot("change-password-page.png", await mainRegion(page));
  });

  // A caller who must change their password (#196): any route sends them here,
  // and the page says why and offers no way out but the change. Entered at "/"
  // so the capture also proves the redirect.
  test("change password page, when the change is required", async ({ page }) => {
    const flaggedMember = { ...FIXED_MEMBER_USER, mustChangePassword: true };
    await injectAuthToken(page);
    await seedActiveCommunity(page, flaggedMember.id);
    await mockAllApiRoutes(page, flaggedMember);

    await page.goto("/");
    await expect(page).toHaveURL(/\/change-password$/);
    await expect(page.getByRole("note")).toHaveText("Por seguridad, debes cambiar tu contraseña antes de continuar.");
    await expect(page.getByRole("button", { name: "Cancelar" })).toHaveCount(0);
    await stabilizePage(page);

    // Layout subject: the main region, with the app bar hidden (see mainRegion).
    await expect(page).toHaveScreenshot("change-password-page-forced.png", await mainRegion(page));
  });
});
