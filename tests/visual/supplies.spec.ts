/**
 * Visual baselines — Supply points: list, detail, coefficient history section and the supply modals.
 *
 * Fixtures, route mocks and navigation helpers live in ./fixtures.
 */

import type { Page } from "@playwright/test";
import {
  test,
  expect,
  FIXED_COMMUNITY_ADMIN_USER,
  FIXED_MEMBER_USER,
  FIXED_SUPPLY_COEFFICIENT_HISTORY,
  FIXED_SUPPLY_ID,
  FIXED_SUPPLY_NAME,
  freezeClock,
  hideAppBar,
  injectAuthToken,
  mainRegion,
  mockAllApiRoutes,
  mockCommunityManagementRoutes,
  mockSupplyHourlyCurveMonths,
  mockSupplyPartitionCoefficientRoutes,
  seedActiveCommunity,
  stabilizePage,
} from "./fixtures";

/**
 * The supply detail captures picture the latest published month's summary
 * (#252); asserted first, so a fixture that empties it fails here instead of
 * being regenerated into a baseline.
 */
async function expectLatestMonthSummary(page: Page) {
  const summary = page.getByRole("region", { name: "Último mes publicado" });
  await expect(summary.getByRole("heading", { name: "Datos de agosto de 2026" })).toBeVisible();
  await expect(summary.getByRole("region", { name: "De la energía que te tocó" }).getByText("Usaste el 45 %")).toBeVisible();
  await expect(summary.getByRole("list", { name: "Totales del periodo" }).getByRole("listitem")).toHaveCount(4);
}

test.describe("Visual baselines", () => {
  // Member-fixture tests: home, supply-points, supply-detail, supply modals
  // Active community is seeded in localStorage so operational UI is visible
  // after the community useEffect auto-selects it.

  test("supplies list page", async ({ page }) => {
    await injectAuthToken(page);
    await seedActiveCommunity(page, FIXED_MEMBER_USER.id);
    await mockAllApiRoutes(page, FIXED_MEMBER_USER);

    await page.goto("/supply-points");
    await stabilizePage(page);

    // Layout subject: the main region, with the app bar hidden (see mainRegion).
    await expect(page).toHaveScreenshot("supplies-list.png", await mainRegion(page));
  });

  test("supply detail page", async ({ page }) => {
    // The page reads no clock since #252; frozen anyway, so no capture can encode the day it ran.
    await freezeClock(page);
    await injectAuthToken(page);
    await seedActiveCommunity(page, FIXED_MEMBER_USER.id);
    await mockAllApiRoutes(page, FIXED_MEMBER_USER);

    await page.goto(`/supply-points/${FIXED_SUPPLY_ID}`);
    await expectLatestMonthSummary(page);
    await stabilizePage(page);

    // Layout subject: the supply's record with its latest-month summary (#252), with the app bar hidden (see mainRegion).
    await expect(page).toHaveScreenshot("supply-detail.png", await mainRegion(page));
  });

  test("supply detail hourly curve download overlay", async ({ page }) => {
    await freezeClock(page);
    await injectAuthToken(page);
    await seedActiveCommunity(page, FIXED_MEMBER_USER.id);
    await mockAllApiRoutes(page, FIXED_MEMBER_USER);
    // Three listed months, one partial, so both kinds of label are pictured (#457).
    await mockSupplyHourlyCurveMonths(page, [
      { month: "2026-09", hoursWithData: 312, expectedHours: 720 },
      { month: "2026-08", hoursWithData: 744, expectedHours: 744 },
      { month: "2026-07", hoursWithData: 744, expectedHours: 744 },
    ]);

    await page.goto(`/supply-points/${FIXED_SUPPLY_ID}`);
    // The preselection is the latest published month: asserted loaded before opening.
    await expectLatestMonthSummary(page);
    await page.getByRole("region", { name: "Curva horaria" }).getByRole("button", { name: "Descargar curva horaria" }).click();
    const overlay = page.getByRole("dialog", { name: "Descargar curva horaria" });
    await expect(overlay.getByRole("heading", { name: "Descargar curva horaria" })).toBeVisible();
    await expect(overlay.getByRole("combobox", { name: "Mes" })).toHaveText("Agosto de 2026 · completo");
    await expect(overlay.getByRole("button", { name: "Descargar", exact: true })).toBeEnabled();
    await stabilizePage(page);

    // Component subject: the dialog from md up, the bottom sheet below, not the page behind it.
    await expect(overlay).toHaveScreenshot("supply-detail-hourly-curve-dialog.png", await hideAppBar(page));
  });

  // The coefficient history section is reachable by the owner as well as by an
  // admin: /supply-points/:id carries no community guard and the endpoint
  // authorises the supply owner. These three cover both roles and the empty
  // state, on a supply that genuinely takes part in two plants.

  test("supply detail coefficient history (admin, two plants)", async ({ page }) => {
    await injectAuthToken(page);
    await seedActiveCommunity(page, FIXED_COMMUNITY_ADMIN_USER.id);
    await mockAllApiRoutes(page, FIXED_COMMUNITY_ADMIN_USER);
    await mockSupplyPartitionCoefficientRoutes(page, FIXED_SUPPLY_COEFFICIENT_HISTORY, FIXED_COMMUNITY_ADMIN_USER);

    await page.goto(`/supply-points/${FIXED_SUPPLY_ID}`);
    await expect(page.getByRole("heading", { name: "Histórico de coeficientes" })).toBeVisible();
    await stabilizePage(page);

    await expect(page.getByTestId("supply-coefficient-history")).toHaveScreenshot("supply-detail-coefficient-history-admin.png", await hideAppBar(page));

    // No plantId filter here, so both plants group; the draft's pending period
    // is withheld even though an admin receives it.
    await expect(page.getByRole("heading", { name: "Planta Solar Norte" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Planta Solar Sur" })).toBeVisible();
    await expect(page.getByText("Reparto ampliación bloque B")).toHaveCount(0);
    // An admin of this community can follow a link to the agreement.
    await expect(page.getByRole("link", { name: "Reparto vecinos bloque A" })).toBeVisible();
  });

  test("supply detail coefficient history (owner, no agreement links)", async ({ page }) => {
    await injectAuthToken(page);
    await seedActiveCommunity(page, FIXED_MEMBER_USER.id);
    await mockAllApiRoutes(page, FIXED_MEMBER_USER);
    await mockSupplyPartitionCoefficientRoutes(page, FIXED_SUPPLY_COEFFICIENT_HISTORY, FIXED_MEMBER_USER);

    await page.goto(`/supply-points/${FIXED_SUPPLY_ID}`);
    await expect(page.getByRole("heading", { name: "Histórico de coeficientes" })).toBeVisible();
    await stabilizePage(page);

    await expect(page.getByTestId("supply-coefficient-history")).toHaveScreenshot("supply-detail-coefficient-history-owner.png", await hideAppBar(page));

    // Same periods, but the agreement route requires the plant's
    // canListSharingAgreements, so an owner is shown names rather than links
    // that would redirect them.
    await expect(page.getByText("Reparto vecinos bloque A")).toBeVisible();
    await expect(page.getByRole("link", { name: "Reparto vecinos bloque A" })).toHaveCount(0);
  });

  test("supply detail coefficient history (empty)", async ({ page }) => {
    await injectAuthToken(page);
    await seedActiveCommunity(page, FIXED_MEMBER_USER.id);
    await mockAllApiRoutes(page, FIXED_MEMBER_USER);
    await mockSupplyPartitionCoefficientRoutes(page, []);

    await page.goto(`/supply-points/${FIXED_SUPPLY_ID}`);
    await expect(page.getByText("Sin periodos aplicados")).toBeVisible();
    await stabilizePage(page);

    await expect(page.getByTestId("supply-coefficient-history")).toHaveScreenshot("supply-detail-coefficient-history-empty.png", await hideAppBar(page));
  });

  // Creating and importing supplies are the community's canManage, and the
  // three modal captures below reach controls only an admin is given. They open
  // as an admin for that reason, not because the modals differ by role -- the
  // panels themselves are identical.
  test("import supplies modal open", async ({ page }) => {
    await injectAuthToken(page);
    await seedActiveCommunity(page, FIXED_COMMUNITY_ADMIN_USER.id);
    await mockAllApiRoutes(page, FIXED_COMMUNITY_ADMIN_USER);

    await page.goto("/supply-points");
    await stabilizePage(page);

    // Scroll the "Importar CSV" button into view (may be off-screen on mobile) then click
    const importBtn = page.getByRole("button", { name: /importar csv/i });
    await importBtn.scrollIntoViewIfNeeded();
    await importBtn.click();

    const dialog = page.getByRole("dialog", { name: /^Importar puntos de suministro en / });
    await expect(dialog.getByRole("heading", { name: /^Importar puntos de suministro en / })).toBeVisible();
    await stabilizePage(page);

    await expect(dialog).toHaveScreenshot("import-supplies-modal.png", await hideAppBar(page));
  });

  test("disable confirmation modal open", async ({ page }) => {
    await injectAuthToken(page);
    await seedActiveCommunity(page, FIXED_COMMUNITY_ADMIN_USER.id);
    await mockAllApiRoutes(page, FIXED_COMMUNITY_ADMIN_USER);

    await page.goto("/supply-points");
    await stabilizePage(page);

    // Open the three-dot menu on the enabled supply row (ES0021000000000000AA)
    await page.getByRole("button", { name: `Más acciones para ${FIXED_SUPPLY_NAME}` }).click();

    // Click "Deshabilitar" in the dropdown — opens DisableConfirmationModal
    await page.getByRole("menuitem", { name: /Deshabilitar/i }).click();

    await page.waitForSelector("text=Deshabilitar punto de suministro");
    await stabilizePage(page);

    await expect(page.getByRole("dialog", { name: /^Deshabilitar punto de suministro en / })).toHaveScreenshot(
      "disable-confirmation-modal.png",
      await hideAppBar(page),
    );
  });

  test("disable success modal open", async ({ page }) => {
    await injectAuthToken(page);
    await seedActiveCommunity(page, FIXED_COMMUNITY_ADMIN_USER.id);
    await mockAllApiRoutes(page, FIXED_COMMUNITY_ADMIN_USER);

    await page.goto("/supply-points");
    await stabilizePage(page);

    // Open the dropdown and trigger the disable confirmation modal
    await page.getByRole("button", { name: `Más acciones para ${FIXED_SUPPLY_NAME}` }).click();
    await page.getByRole("menuitem", { name: /Deshabilitar/i }).click();
    await page.waitForSelector("text=Deshabilitar punto de suministro");

    // Confirm — fires POST /api/v1/supplies/{id}/disable (mocked → 200)
    // then opens DisableSuccessModal
    await page.getByRole("button", { name: /^Deshabilitar$/i }).click();

    await page.waitForSelector("text=ha sido deshabilitado");
    await stabilizePage(page);

    await expect(
      page.getByRole("dialog", { name: "El punto de suministro ES0021000000000000AA ha sido deshabilitado" }),
    ).toHaveScreenshot("disable-success-modal.png", await hideAppBar(page));
  });

  // The same list as a community admin. The member capture above shows the
  // read-only shape; this one is where create, import and the row menus live,
  // and nothing captured that layout before -- only its modals.
  test("supplies list page (community admin)", async ({ page }) => {
    await injectAuthToken(page);
    await seedActiveCommunity(page, FIXED_COMMUNITY_ADMIN_USER.id);
    await mockAllApiRoutes(page, FIXED_COMMUNITY_ADMIN_USER);

    await page.goto("/supply-points");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await stabilizePage(page);

    // Layout subject: the main region, with the app bar hidden (see mainRegion).
    await expect(page).toHaveScreenshot("supplies-list-admin.png", await mainRegion(page));
  });

  // The supply forms open over the list (#372). Admitted: the fields, the
  // owner picker and the footer composed in a sheet or a dialog are a pixel
  // risk; what each form offers, sends and locks is asserted in
  // SupplyFormDialog.create/.edit.spec.tsx and SupplyPointsPage.supplyForm.spec.tsx.
  test("create supply overlay", async ({ page }) => {
    await injectAuthToken(page);
    await seedActiveCommunity(page, FIXED_COMMUNITY_ADMIN_USER.id);
    await mockAllApiRoutes(page, FIXED_COMMUNITY_ADMIN_USER);
    // The owner options are the community's memberships (#388); without this
    // the broad communities route would answer them with a list of communities.
    await mockCommunityManagementRoutes(page);

    await page.goto("/supply-points");
    await page.getByRole("button", { name: "Nuevo Punto de Suministro" }).click();
    const dialog = page.getByRole("dialog", { name: /^Crear punto de suministro en / });
    // The owners have loaded: a capture of a spinning picker would look plausible.
    await expect(dialog.getByRole("button", { name: "Crear punto de suministro" })).toBeEnabled();
    await expect(dialog.getByLabel(/^CUPS/)).toBeEditable();
    await stabilizePage(page);

    await expect(dialog).toHaveScreenshot("supply-form-create-overlay.png", await hideAppBar(page));
  });

  test("edit supply overlay", async ({ page }) => {
    await injectAuthToken(page);
    await seedActiveCommunity(page, FIXED_COMMUNITY_ADMIN_USER.id);
    await mockAllApiRoutes(page, FIXED_COMMUNITY_ADMIN_USER);

    await page.goto("/supply-points");
    await page.getByRole("button", { name: `Más acciones para ${FIXED_SUPPLY_NAME}` }).click();
    await page.getByRole("menuitem", { name: "Editar" }).click();
    const dialog = page.getByRole("dialog", { name: "Editar punto de suministro" });
    // Seeded from the supply: a capture of empty fields would look plausible.
    await expect(dialog.getByLabel(/^Nombre/)).toHaveValue(FIXED_SUPPLY_NAME);
    await expect(dialog.getByLabel(/^CUPS/)).toHaveValue("ES0021000000000000AA");
    await stabilizePage(page);

    await expect(dialog).toHaveScreenshot("supply-form-edit-overlay.png", await hideAppBar(page));
  });

  // Deleting a supply (#290). Each state below is asserted in Vitest first
  // (SupplyPointsPage.spec.tsx, SupplyDetailPage.spec.tsx, SupplyDeletion.spec.tsx);
  // these capture what only pixels show.

  // Admitted: the card menu gained a destructive item, its icon and colour, and
  // its height grew. A layout regression there is a pixel change.
  test("supply card actions menu (community admin)", async ({ page }) => {
    await injectAuthToken(page);
    await seedActiveCommunity(page, FIXED_COMMUNITY_ADMIN_USER.id);
    await mockAllApiRoutes(page, FIXED_COMMUNITY_ADMIN_USER);

    await page.goto("/supply-points");
    await expect(page.getByRole("link", { name: "Casa Principal" })).toBeVisible();
    await stabilizePage(page);

    // The enabled supply's menu, which proves it by offering "Deshabilitar"
    // rather than "Activar".
    await page.getByRole("button", { name: `Más acciones para ${FIXED_SUPPLY_NAME}` }).click();
    await expect(page.getByRole("menuitem", { name: "Deshabilitar" })).toBeVisible();
    await expect(page.getByRole("menuitem", { name: "Eliminar punto de suministro" })).toBeVisible();
    await stabilizePage(page);

    await expect(page.getByRole("menu")).toHaveScreenshot("supply-card-actions-menu-admin.png", await hideAppBar(page));
  });

  // Admitted: a new destructive dialog whose layout (CUPS block, name, owner,
  // consequence) has no other capture. Opened from the detail page, whose menu
  // button names the supply uniquely; the dialog is the same from the list.
  test("delete supply confirmation modal open", async ({ page }) => {
    await freezeClock(page);
    await injectAuthToken(page);
    await seedActiveCommunity(page, FIXED_COMMUNITY_ADMIN_USER.id);
    await mockAllApiRoutes(page, FIXED_COMMUNITY_ADMIN_USER);

    await page.goto(`/supply-points/${FIXED_SUPPLY_ID}`);
    await stabilizePage(page);

    await page.getByRole("button", { name: "Más opciones del punto de suministro" }).click();
    await page.getByRole("menuitem", { name: "Eliminar punto de suministro" }).click();
    const dialog = page.getByRole("dialog", { name: /^Eliminar punto de suministro de / });
    await expect(dialog.getByText("ES0021000000000000AA")).toBeVisible();
    await stabilizePage(page);

    await expect(dialog).toHaveScreenshot("delete-supply-confirmation-modal.png", await hideAppBar(page));
  });

  // Admitted: the detail header gained a menu button beside the title for a
  // caller who may delete, which moves the title's wrapping on a phone. The
  // member capture above is the header without it.
  test("supply detail page (community admin)", async ({ page }) => {
    // The page reads no clock since #252; frozen anyway, so no capture can encode the day it ran.
    await freezeClock(page);
    await injectAuthToken(page);
    await seedActiveCommunity(page, FIXED_COMMUNITY_ADMIN_USER.id);
    await mockAllApiRoutes(page, FIXED_COMMUNITY_ADMIN_USER);

    await page.goto(`/supply-points/${FIXED_SUPPLY_ID}`);
    await expect(page.getByRole("button", { name: "Más opciones del punto de suministro" })).toBeVisible();
    await expectLatestMonthSummary(page);
    await stabilizePage(page);

    // Layout subject: the supply's record with its latest-month summary (#252), with the app bar hidden (see mainRegion).
    await expect(page).toHaveScreenshot("supply-detail-admin.png", await mainRegion(page));
  });

  // Admitted: the base state of the upload overlay (#463), a new component whose
  // guide wraps differently in the bottom sheet and the dialog. Its texts, its
  // states and its gating are asserted in SupplyDetailPage.hourlyCurveUpload.spec.tsx.
  test("supply detail hourly curve upload overlay (community admin)", async ({ page }) => {
    await freezeClock(page);
    await injectAuthToken(page);
    await seedActiveCommunity(page, FIXED_COMMUNITY_ADMIN_USER.id);
    await mockAllApiRoutes(page, FIXED_COMMUNITY_ADMIN_USER);

    await page.goto(`/supply-points/${FIXED_SUPPLY_ID}`);
    await page.getByRole("region", { name: "Curva horaria" }).getByRole("button", { name: "Subir curva horaria" }).click();
    const overlay = page.getByRole("dialog", { name: "Subir curva horaria" });
    await expect(overlay.getByRole("heading", { name: "Subir curva horaria" })).toBeVisible();
    await expect(overlay.getByText("Por ahora solo se admiten ficheros descargados de e-distribución.")).toBeVisible();
    await expect(overlay.getByText("Descarga el fichero CSV y súbelo aquí.")).toBeVisible();
    await expect(overlay.getByRole("button", { name: "Seleccionar fichero CSV" })).toBeVisible();
    await expect(overlay.getByRole("button", { name: "Subir", exact: true })).toBeDisabled();
    await stabilizePage(page);

    // Component subject: the dialog from md up, the bottom sheet below, not the page behind it.
    await expect(overlay).toHaveScreenshot("supply-detail-hourly-curve-upload-dialog.png", await hideAppBar(page));
  });
});
