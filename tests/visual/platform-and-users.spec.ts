/**
 * Visual baselines — Platform-admin screens: the platform dashboard, the communities and the
 * platform admins.
 *
 * Fixtures, route mocks and navigation helpers live in ./fixtures.
 */

import { type Route } from "@playwright/test";
import {
  test,
  expect,
  DASHBOARD_COMMUNITIES,
  FIXED_COMMUNITY_ADMIN_USER,
  FIXED_COMMUNITY_ADMINS,
  FIXED_COMMUNITY_ID,
  hideAppBar,
  FIXED_PLATFORM_ADMIN_USER,
  injectAuthToken,
  mainRegion,
  mockAllApiRoutes,
  mockCommunityAdminsRoutes,
  mockPlatformAdminsRoutes,
  seedActiveCommunity,
  stabilizePage,
} from "./fixtures";

test.describe("Visual baselines", () => {
  // Platform-admin fixture tests: /platform (welcome), the communities and /platform-admins.
  // Platform capabilities come off the current user, with no community
  // selection to wait for, so a direct page.goto() has always worked here.

  // Platform dashboard — populated. A richer communities fixture (registered
  // AFTER mockAllApiRoutes so it is consulted first) exercises every KPI, the
  // attention panel (all three signals), and all four status-chip variants.
  test("platform dashboard (populated)", async ({ page }) => {
    await injectAuthToken(page);
    await mockAllApiRoutes(page, FIXED_PLATFORM_ADMIN_USER);
    await page.route(
      (url) => url.href.includes("/api/v1/communities") && !url.href.includes("/supplies"),
      (route: Route) =>
        route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify(DASHBOARD_COMMUNITIES),
        }),
    );

    await page.goto("/platform");
    await stabilizePage(page);

    // Layout subject: the main region, with the app bar masked (see mainRegion).
    await expect(page).toHaveScreenshot("platform-dashboard-populated.png", await mainRegion(page));
  });

  // Platform dashboard — empty (0 communities → first-community empty state).
  test("platform dashboard (empty)", async ({ page }) => {
    await injectAuthToken(page);
    await mockAllApiRoutes(page, FIXED_PLATFORM_ADMIN_USER);
    await page.route(
      (url) => url.href.includes("/api/v1/communities") && !url.href.includes("/supplies"),
      (route: Route) =>
        route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify([]),
        }),
    );

    await page.goto("/platform");
    await stabilizePage(page);

    // Layout subject: the main region, with the app bar masked (see mainRegion).
    await expect(page).toHaveScreenshot("platform-dashboard-empty.png", await mainRegion(page));
  });

  /**
   * Not a baseline: an assertion, so it writes no PNG and nothing has to be
   * regenerated for it. The subject is reachability, which a screenshot would
   * only record indirectly.
   *
   * /integrations gates on the community's canManage. A platform admin who
   * belongs to no community holds no community capability at all, and the
   * platform flag is never a grant over a community's data -- so the guard
   * denies, sends them to "/", and the landing redirect lands them on
   * /platform. The page's own cards are gated too (IntegrationsPage.spec.tsx),
   * but this is the route refusing before any of that is reached.
   */
  test("a platform admin who is not a member cannot reach integrations", async ({ page }) => {
    await injectAuthToken(page);
    await mockAllApiRoutes(page, FIXED_PLATFORM_ADMIN_USER);

    await page.goto("/integrations");
    await stabilizePage(page);

    await expect(page).toHaveURL(/\/platform$/);
    await expect(page.getByRole("heading", { name: "Integraciones" })).toHaveCount(0);
  });

  /**
   * An assertion, not a baseline, for the same reason as the one above: the
   * subject is which capability the route asks for, and no screenshot records
   * that.
   *
   * Nothing else covers it. No unit test reads the route-to-capability mapping in
   * App.tsx -- CapabilityRoute.spec passes the requirement in directly -- so this
   * is the only test that fails if that line is changed back.
   */
  test("the platform overview asks for canAdministerPlatform, not canListUsers", async ({ page }) => {
    // A community admin holds canListUsers -- the backend grants it to anyone
    // who administers a community -- and none of the platform's own
    // capabilities. So the overview admits them if it asks for canListUsers and
    // refuses them if it asks for canAdministerPlatform, which is what this pins.
    await injectAuthToken(page);
    await seedActiveCommunity(page, FIXED_COMMUNITY_ADMIN_USER.id);
    await mockAllApiRoutes(page, FIXED_COMMUNITY_ADMIN_USER);

    await page.goto("/platform");
    await stabilizePage(page);

    await expect(page).not.toHaveURL(/\/platform$/);
    await expect(page.getByRole("heading", { name: "Administración de plataforma" })).toHaveCount(0);
  });

  // Editing a community has no route of its own since #374: it opens over the
  // list from the row menu, which offers it on that row's canUpdate. Which
  // rows offer it, per capability, is asserted in CommunitiesPage.spec.tsx;
  // this pins that the served platform-admin fixture reaches the form.
  test("editing a community opens from the row menu on the row's canUpdate", async ({ page }) => {
    await injectAuthToken(page);
    await mockAllApiRoutes(page, FIXED_PLATFORM_ADMIN_USER);

    await page.goto("/communities");
    await stabilizePage(page);
    await page.getByRole("button", { name: /^Más acciones para / }).first().click();
    await page.getByRole("menuitem", { name: "Editar" }).click();

    await expect(page.getByRole("dialog", { name: "Editar comunidad" })).toBeVisible();
    await expect(page).toHaveURL(/\/communities$/);
  });

  // ── The four platform screens that had no capture ────────────────────────
  // /communities appeared only in layout-budgets.spec.ts, which measures its
  // header and takes no picture; the other three had assertion-only coverage
  // proving who may reach them, which says nothing about what they look like.

  test("communities list page", async ({ page }) => {
    await injectAuthToken(page);
    await mockAllApiRoutes(page, FIXED_PLATFORM_ADMIN_USER);
    // Registered after mockAllApiRoutes so it is consulted first: the richer
    // fixture is what gives the table more than one row.
    await page.route(
      (url) => /\/api\/v1\/communities(\?|$)/.test(url.href),
      (route: Route) =>
        route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify(DASHBOARD_COMMUNITIES),
        }),
    );

    await page.goto("/communities");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await stabilizePage(page);

    // Layout subject: the main region, with the app bar hidden (see mainRegion).
    await expect(page).toHaveScreenshot("communities-list-page.png", await mainRegion(page));
  });

  // The community forms and a community's contact open over the list (#374).
  // Admitted: the fields, the scope header, the channel list and the footer
  // composed in a sheet or a dialog are a pixel risk; what each offers, sends,
  // locks and shows is asserted in CommunityFormDialog.create/.edit.spec.tsx,
  // CommunitiesPage.communityForm.spec.tsx and CommunityContactDialog.spec.tsx.
  test("create community overlay", async ({ page }) => {
    await injectAuthToken(page);
    await mockAllApiRoutes(page, FIXED_PLATFORM_ADMIN_USER);

    await page.goto("/communities");
    await page.getByRole("button", { name: "Nueva Comunidad" }).click();
    const dialog = page.getByRole("dialog", { name: "Crear nueva comunidad" });
    // The action has been handed out: a capture of a form that cannot submit would look plausible.
    await expect(dialog.getByRole("button", { name: "Crear comunidad" })).toBeEnabled();
    await expect(dialog.getByRole("textbox", { name: /^Nombre/ })).toBeEditable();
    await stabilizePage(page);

    await expect(dialog).toHaveScreenshot("community-form-create-overlay.png", await hideAppBar(page));
  });

  test("edit community overlay", async ({ page }) => {
    await injectAuthToken(page);
    await mockAllApiRoutes(page, FIXED_PLATFORM_ADMIN_USER);

    await page.goto("/communities");
    await page.getByRole("button", { name: /^Más acciones para / }).first().click();
    await page.getByRole("menuitem", { name: "Editar" }).click();
    const dialog = page.getByRole("dialog", { name: "Editar comunidad" });
    // Seeded from the community: a capture of empty fields would look plausible.
    await expect(dialog.getByRole("textbox", { name: /^Nombre/ })).not.toHaveValue("");
    await expect(dialog.getByRole("textbox", { name: /^Código/ })).not.toHaveValue("");
    await expect(dialog.getByRole("button", { name: "Guardar" })).toBeEnabled();
    await stabilizePage(page);

    await expect(dialog).toHaveScreenshot("community-form-edit-overlay.png", await hideAppBar(page));
  });

  test("community contact overlay", async ({ page }) => {
    await injectAuthToken(page);
    await mockAllApiRoutes(page, FIXED_PLATFORM_ADMIN_USER);

    await page.goto("/communities");
    await page.getByRole("button", { name: /^Más acciones para / }).first().click();
    await page.getByRole("menuitem", { name: "Ver contacto" }).click();
    const dialog = page.getByRole("dialog", { name: "Contacto" });
    // The channels have arrived: a capture of the spinner would look plausible.
    await expect(dialog.getByRole("list", { name: "Canales de contacto" })).toBeVisible();
    await stabilizePage(page);

    await expect(dialog).toHaveScreenshot("community-contact-overlay.png", await hideAppBar(page));
  });

  // A community's admins (#276): the status chips with their invitation
  // captions, and a missing phone, side by side in one table -- the
  // composition is what a pixel change can break. Each state's behaviour is
  // asserted in Vitest.
  test("community admins page", async ({ page }) => {
    await injectAuthToken(page);
    await mockAllApiRoutes(page, FIXED_PLATFORM_ADMIN_USER);
    await mockCommunityAdminsRoutes(page, FIXED_PLATFORM_ADMIN_USER);

    await page.goto(`/communities/${FIXED_COMMUNITY_ID}/admins`);
    // Each state's text, before the capture: a list that failed to load, or a
    // fixture that lost a state, would otherwise make a plausible baseline.
    const main = page.getByRole("main");
    await expect(main.getByText("Rosa Activa Gómez")).toBeVisible();
    // The members page's derived status (UI-MBR-030), with no link caption.
    await expect(main.getByText("Activo", { exact: true })).toBeVisible();
    await expect(main.getByText("Invitación enviada", { exact: true })).toBeVisible();
    await expect(main.getByText("Invitación caducada o revocada", { exact: true })).toBeVisible();
    await expect(main.getByText("Suspendido", { exact: true })).toBeVisible();
    await expect(main.getByText("Pendiente", { exact: true })).toHaveCount(0);
    await expect(main.getByText(/Enlace activo hasta el|Enlace caducado o revocado/)).toHaveCount(0);
    await stabilizePage(page);

    // Layout subject: the main region, with the app bar hidden (see mainRegion).
    await expect(page).toHaveScreenshot("community-admins-page.png", await mainRegion(page));
  });

  // An admin row's menu (#480): "Eliminar" last, below a divider, in the error
  // colour, disabled with the supply owner's reason as a second line, wrapping
  // inside the menu at 390 px -- the colour and the wrap are what jsdom cannot
  // see. That the item is disabled, why, and what it sends, is asserted in
  // Vitest (CommunityAdminsPage.spec.tsx).
  test("community admins remove menu", async ({ page }) => {
    await injectAuthToken(page);
    await mockAllApiRoutes(page, FIXED_PLATFORM_ADMIN_USER);
    const [owner, ...others] = FIXED_COMMUNITY_ADMINS;
    await mockCommunityAdminsRoutes(page, FIXED_PLATFORM_ADMIN_USER, { admins: [{ ...owner, ownsSupplies: true }, ...others] });

    await page.goto(`/communities/${FIXED_COMMUNITY_ID}/admins`);
    await page.getByRole("button", { name: `Más acciones para ${owner.fullName}` }).click();
    const menu = page.getByRole("menu");
    // The disabled item and its reason, before the capture: a menu without
    // them would make a plausible baseline.
    const remove = menu.getByRole("menuitem", { name: /Eliminar/ });
    await expect(remove).toHaveAttribute("aria-disabled", "true");
    await expect(
      remove.getByText("Es titular de puntos de suministro en esta comunidad. Pide a la comunidad que cambie el titular o suspéndele."),
    ).toBeVisible();
    await expect(menu.getByRole("menuitem", { name: "Suspender" })).toBeVisible();
    await stabilizePage(page);

    // Component subject: the menu, with the app bar hidden (see hideAppBar).
    await expect(menu).toHaveScreenshot("community-admins-remove-menu.png", await hideAppBar(page));
  });

  // The admin invitation form (#276): an editable DNI and three of the record's
  // fields, two of them required, under a notice -- a field set of its own,
  // whose layout at 390 px is what can break. Its validation and requests are
  // asserted in Vitest.
  test("community admin invite dialog", async ({ page }) => {
    await injectAuthToken(page);
    await mockAllApiRoutes(page, FIXED_PLATFORM_ADMIN_USER);
    await mockCommunityAdminsRoutes(page, FIXED_PLATFORM_ADMIN_USER);

    await page.goto(`/communities/${FIXED_COMMUNITY_ID}/admins`);
    await expect(page.getByRole("main").getByText("Rosa Activa Gómez")).toBeVisible();
    await page.getByRole("button", { name: "Invitar administrador" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByRole("heading", { name: /^Invitar administrador a/ })).toBeVisible();
    await expect(dialog.getByLabel(/^DNI\/NIE\/NIF/)).toBeEditable();
    await expect(dialog.getByLabel(/^Teléfono/)).toBeVisible();
    await stabilizePage(page);

    await expect(dialog).toHaveScreenshot("community-admin-invite-dialog.png", await hideAppBar(page));
  });

  // The platform admins (#285): the caller's own row without a kebab, an
  // enabled and a disabled chip, and an admin with no email, side by side in
  // one table, with two pending invitations and their link captions (#288) --
  // the composition is what a pixel change can break. Each row's behaviour,
  // revoke and the invitation writes included, is asserted in Vitest.
  test("platform admins page", async ({ page }) => {
    await injectAuthToken(page);
    await mockAllApiRoutes(page, FIXED_PLATFORM_ADMIN_USER);
    await mockPlatformAdminsRoutes(page, FIXED_PLATFORM_ADMIN_USER);

    await page.goto("/platform-admins");
    // Each treatment's text, before the capture: a list that failed to load,
    // or a fixture that lost a row, would otherwise make a plausible baseline.
    const main = page.getByRole("main");
    await expect(main.getByText("Javier Ruiz Pardo")).toBeVisible();
    await expect(main.getByText("Tomás Herrera Gil")).toBeVisible();
    await expect(main.getByText("Habilitado", { exact: true })).toHaveCount(3);
    await expect(main.getByText("Deshabilitado", { exact: true })).toBeVisible();
    await expect(main.getByText("Pendiente", { exact: true })).toHaveCount(2);
    await expect(main.getByText("Enlace activo hasta el 8 jul 2026")).toBeVisible();
    await expect(main.getByText("Enlace caducado o revocado")).toBeVisible();
    await stabilizePage(page);

    // Layout subject: the main region, with the app bar hidden (see mainRegion).
    await expect(page).toHaveScreenshot("platform-admins-page.png", await mainRegion(page));
  });

  // The platform-admin invitation's form (#288): the community admin form's
  // fields without the phone, and an explanation of the code. Its behaviour is
  // asserted in PlatformAdminsPage.invitations.spec.tsx.
  test("platform admin invite dialog", async ({ page }) => {
    await injectAuthToken(page);
    await mockAllApiRoutes(page, FIXED_PLATFORM_ADMIN_USER);
    await mockPlatformAdminsRoutes(page, FIXED_PLATFORM_ADMIN_USER);

    await page.goto("/platform-admins");
    await expect(page.getByRole("main").getByText("Javier Ruiz Pardo")).toBeVisible();
    await page.getByRole("button", { name: "Invitar administrador de plataforma" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByRole("heading", { name: "Invitar administrador de plataforma" })).toBeVisible();
    await expect(dialog.getByLabel(/^DNI\/NIE\/NIF/)).toBeEditable();
    await expect(dialog.getByRole("textbox", { name: "Email", exact: true })).toBeVisible();
    await stabilizePage(page);

    await expect(dialog).toHaveScreenshot("platform-admin-invite-dialog.png", await hideAppBar(page));
  });

  // The confirmation code, shown once after an invitation (#288): a grouped,
  // monospace code with its copy button and the warnings -- a treatment no
  // other dialog has. What it holds and when it closes is asserted in Vitest.
  test("platform admin confirmation code dialog", async ({ page }) => {
    await injectAuthToken(page);
    await mockAllApiRoutes(page, FIXED_PLATFORM_ADMIN_USER);
    await mockPlatformAdminsRoutes(page, FIXED_PLATFORM_ADMIN_USER);

    await page.goto("/platform-admins");
    await expect(page.getByRole("main").getByText("Javier Ruiz Pardo")).toBeVisible();
    await page.getByRole("button", { name: "Invitar administrador de plataforma" }).click();
    const form = page.getByRole("dialog");
    await form.getByLabel(/^DNI\/NIE\/NIF/).fill("12345678Z");
    await form.getByLabel(/^Nombre completo/).fill("Marta Gil Sanz");
    await form.getByRole("textbox", { name: "Email", exact: true }).fill("marta.gil@conluz.test");
    await form.getByRole("button", { name: "Invitar" }).click();
    const dialog = page.getByRole("dialog", { name: "Código de confirmación" });
    await expect(dialog.getByText("K7Q2-M9XZ")).toBeVisible();
    await expect(dialog.getByText("Marta Gil Sanz")).toBeVisible();
    await stabilizePage(page);

    await expect(dialog).toHaveScreenshot("platform-admin-code-dialog.png", await hideAppBar(page));
  });

});
