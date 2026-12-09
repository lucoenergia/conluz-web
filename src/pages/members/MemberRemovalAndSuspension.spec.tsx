import "@testing-library/jest-dom";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { MembershipResponse } from "../../api/models";
import { buildMembershipCapabilities } from "../../test/fixtures";
import { renderWithProviders } from "../../test/renderWithProviders";
import {
  CALLER_ID,
  COMMUNITY_ID,
  COMMUNITY_NAME,
  removeUrl,
  requestsTo,
  restError,
  rosterRow,
  serveMembersPage,
  writesSent,
  type Writes,
} from "./MembersPage.testUtils";
import { MembersPage } from "./MembersPage";

/**
 * What removing and suspending a member does, stated before it is sent, and a
 * supply owner's removal blocked up front (#480, lucoenergia/conluz#663 and
 * #667).
 *
 * Tier 2: the real generated hooks, actions layer and QueryClient run, and only
 * the HTTP layer is mocked, so a test sees whether a request was sent at all.
 */
const { mockCustomInstance, mockErrorDispatch } = vi.hoisted(() => ({
  mockCustomInstance: vi.fn(),
  mockErrorDispatch: vi.fn(),
}));

// Spread the original: the harness's AuthProvider uses AXIOS_INSTANCE from this module.
vi.mock(import("../../http/custom-instance"), async (importOriginal) => ({
  ...(await importOriginal()),
  customInstance: (config) => mockCustomInstance(config),
}));

// The page's failure slot is the layout's toast, which is not rendered here.
vi.mock(import("../../context/error.context"), async (importOriginal) => ({
  ...(await importOriginal()),
  useErrorDispatch: () => mockErrorDispatch,
}));

const OWNER_REASON =
  "Es titular de puntos de suministro en esta comunidad. Cambia el titular o da de baja esos puntos y suspéndele para quitarle el acceso.";
const LAST_ADMIN_REASON =
  "Es el último administrador activo de la comunidad. Primero haz administrador a otro miembro activo.";

const REMOVAL_SENTENCES = [
  `Se borrará su ficha de miembro en ${COMMUNITY_NAME}: datos de contacto, número de miembro e inversión registrada.`,
  "Si no pertenece a ninguna otra comunidad, también se eliminará su cuenta de Conluz.",
  "No se puede deshacer. Para volver a darle de alta tendrás que registrarle e invitarle de nuevo.",
  "Si solo quieres quitarle el acceso, suspéndele: se conservan todos sus datos y puedes reactivarle cuando quieras.",
];

const SUSPENSION_SENTENCES = [
  `Dejará de poder entrar en ${COMMUNITY_NAME}: no verá sus puntos, sus consumos ni los datos de la comunidad.`,
  "Sus puntos de suministro siguen en la comunidad y en los repartos, y sus datos se siguen recogiendo.",
  "No se borra nada y puedes reactivarle cuando quieras. Sus otras comunidades no se ven afectadas.",
];
const SUPPLY_SENTENCE = "Si deja la comunidad, da de baja también sus puntos con la fecha de salida o cámbialos de titular.";
const LINK_SENTENCE = "Se anulará su enlace de invitación. Si le reactivas, tendrás que reenviársela.";
const REACTIVATION_SENTENCE = `Volverá a tener acceso a ${COMMUNITY_NAME} con todos sus datos.`;
const RESEND_SENTENCE = "Después, reenvíale la invitación.";

const REMOVE_TITLE = `Eliminar miembro de ${COMMUNITY_NAME}`;
const SUSPEND_TITLE = `Suspender miembro en ${COMMUNITY_NAME}`;
const REACTIVATE_TITLE = `Reactivar miembro en ${COMMUNITY_NAME}`;

const ACCEPTED = { acceptedAt: "2026-01-15T09:00:00Z" };

/** An accepted member who owns supplies in the community. */
const OLGA_OWNER = rosterRow("u-olga", "Olga Titular", { ...ACCEPTED, ownsSupplies: true });
/** An accepted member who owns none. */
const NICO_NOT_OWNER = rosterRow("u-nico", "Nico Sinpuntos", { ...ACCEPTED, ownsSupplies: false });
/** The last active admin, who also owns supplies: both reasons apply. */
const LIDIA_LAST_OWNER = rosterRow("u-lidia", "Lidia Última", {
  ...ACCEPTED,
  role: "COMMUNITY_ADMIN",
  lastActiveAdmin: true,
  ownsSupplies: true,
  capabilities: buildMembershipCapabilities({ canUpdateRole: true, canDelete: true, canEditRecord: true }),
});
/** The caller's own row: the backend never offers its removal (lucoenergia/conluz#669). */
const OWN_ROW = rosterRow(CALLER_ID, "Ada Admin", {
  ...ACCEPTED,
  role: "COMMUNITY_ADMIN",
  ownsSupplies: true,
  capabilities: buildMembershipCapabilities({ canUpdateRole: true, canEditRecord: true }),
});
/** Pending, invited, with a link that still works. */
const PEPA_LINKED = rosterRow("u-pepa", "Pepa Enlace", {
  invitedAt: "2026-10-01T10:00:00Z",
  invitationExpiresAt: "2026-10-08T10:00:00Z",
});
/** Pending, invited, and the link no longer works. */
const LUIS_LAPSED = rosterRow("u-luis", "Luis Caducado", {
  invitedAt: "2026-09-01T10:00:00Z",
  invitationExpiresAt: null,
});
/** Pending and suspended, the link revoked when they were suspended. */
const SARA_PENDING_SUSPENDED = rosterRow("u-sara", "Sara Pendiente", { enabled: false, invitedAt: "2026-09-01T10:00:00Z" });
/** Accepted and suspended. */
const TOMAS_SUSPENDED = rosterRow("u-tomas", "Tomás Suspendido", { ...ACCEPTED, enabled: false });

const ROSTER = [
  OLGA_OWNER,
  NICO_NOT_OWNER,
  LIDIA_LAST_OWNER,
  OWN_ROW,
  PEPA_LINKED,
  LUIS_LAPSED,
  SARA_PENDING_SUSPENDED,
  TOMAS_SUSPENDED,
];

/** The row as a backend that predates lucoenergia/conluz#663 sends it: without the field. */
function withoutOwnsSupplies(membership: MembershipResponse): MembershipResponse {
  const older: Partial<MembershipResponse> = { ...membership };
  delete older.ownsSupplies;
  // Deliberately incomplete: the missing field is the subject of the test.
  return older as MembershipResponse;
}

const serve = (current: MembershipResponse[] = ROSTER, writes: Writes = {}) =>
  serveMembersPage(mockCustomInstance, { current }, writes);

const renderPage = async (firstName = "Olga Titular") => {
  const rendered = renderWithProviders(<MembersPage />, { activeCommunityId: COMMUNITY_ID, token: "a-token" });
  await screen.findByText(firstName);
  return rendered;
};

type User = ReturnType<typeof userEvent.setup>;

async function menuOf(u: User, name: string) {
  await u.click(screen.getByRole("button", { name: `Más acciones para ${name}` }));
  return screen.findByRole("menu");
}

async function openFromMenu(u: User, name: string, item: string, title: string) {
  const menu = await menuOf(u, name);
  await u.click(within(menu).getByRole("menuitem", { name: item }));
  return screen.findByRole("dialog", { name: title });
}

/** Every sentence of a dialog's body, in order: its body2 paragraphs, not the scope header. */
const sentencesOf = (dialog: HTMLElement) =>
  // Structural: the sentences have no role of their own; the typography variant tells body from header.
  Array.from(dialog.querySelectorAll("p.MuiTypography-body2")).map((paragraph) => paragraph.textContent ?? "");

beforeEach(() => {
  mockErrorDispatch.mockReset();
});

describe("Eliminar on a supply owner's row", () => {
  it("UI-MBR-048 is shown disabled with the reason, opens nothing and sends nothing", async () => {
    // A disabled MenuItem ignores pointer events; the click is the user's attempt.
    const u = userEvent.setup({ pointerEventsCheck: 0 });
    const router = serve();
    await renderPage();

    const menu = await menuOf(u, "Olga Titular");
    const item = within(menu).getByRole("menuitem", { name: /Eliminar/ });
    expect(item).toHaveAttribute("aria-disabled", "true");
    expect(within(item).getByText(OWNER_REASON)).toBeInTheDocument();

    await u.click(item);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(writesSent(router)).toEqual([]);
  });

  it("UI-MBR-048 UI-MBR-026 show only the last-active-admin reason when both apply", async () => {
    const u = userEvent.setup();
    serve();
    await renderPage();

    const menu = await menuOf(u, "Lidia Última");
    const item = within(menu).getByRole("menuitem", { name: /Eliminar/ });
    expect(item).toHaveAttribute("aria-disabled", "true");
    expect(within(item).getByText(LAST_ADMIN_REASON)).toBeInTheDocument();
    expect(within(menu).queryByText(OWNER_REASON)).not.toBeInTheDocument();
  });

  it("UI-MBR-048 leaves Eliminar enabled, without a reason, on a row that owns no supply", async () => {
    const u = userEvent.setup();
    serve();
    await renderPage();

    const menu = await menuOf(u, "Nico Sinpuntos");
    expect(within(menu).getByRole("menuitem", { name: "Eliminar" })).not.toHaveAttribute("aria-disabled");
    expect(within(menu).queryByText(OWNER_REASON)).not.toBeInTheDocument();
  });

  it("UI-MBR-048 counts an absent ownsSupplies as false", async () => {
    const u = userEvent.setup();
    serve([withoutOwnsSupplies(OLGA_OWNER), NICO_NOT_OWNER]);
    await renderPage();

    const menu = await menuOf(u, "Olga Titular");
    expect(within(menu).getByRole("menuitem", { name: "Eliminar" })).not.toHaveAttribute("aria-disabled");
    expect(within(menu).queryByText(OWNER_REASON)).not.toBeInTheDocument();
  });

  it("UI-MBR-048 UI-MBR-026 offer no Eliminar on the caller's own row, whatever its lastActiveAdmin and ownsSupplies", async () => {
    const u = userEvent.setup();
    serve([OLGA_OWNER, { ...OWN_ROW, lastActiveAdmin: true }]);
    await renderPage();

    const menu = await menuOf(u, "Ada Admin");
    expect(within(menu).queryByRole("menuitem", { name: /Eliminar/ })).not.toBeInTheDocument();
    expect(within(menu).queryByText(OWNER_REASON)).not.toBeInTheDocument();
    expect(within(menu).getByRole("menuitem", { name: "Cambiar rol" })).toBeInTheDocument();
  });
});

describe("the removal confirmation", () => {
  it("UI-MBR-047 names the member and the community, and says what is lost, that it cannot be undone and the alternative", async () => {
    const u = userEvent.setup();
    serve();
    await renderPage();

    const dialog = await openFromMenu(u, "Nico Sinpuntos", "Eliminar", REMOVE_TITLE);
    expect(sentencesOf(dialog)).toEqual([`¿Eliminar a Nico Sinpuntos de ${COMMUNITY_NAME}?`, ...REMOVAL_SENTENCES]);
    const confirm = within(dialog).getByRole("button", { name: "Eliminar" });
    expect(confirm).toHaveClass("MuiButton-colorError");
  });

  it("UI-MBR-047 says the same of every member: nothing hints at another community", async () => {
    const u = userEvent.setup();
    // The payload carries nothing about other communities; two members the
    // backend would treat differently (one with an account elsewhere) read alike.
    const alsoElsewhere = rosterRow("u-eva", "Eva Otracomunidad", { ...ACCEPTED, ownsSupplies: false });
    serve([NICO_NOT_OWNER, alsoElsewhere, OLGA_OWNER]);
    await renderPage();

    const first = sentencesOf(await openFromMenu(u, "Nico Sinpuntos", "Eliminar", REMOVE_TITLE));
    await u.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Cancelar" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    const second = sentencesOf(await openFromMenu(u, "Eva Otracomunidad", "Eliminar", REMOVE_TITLE));

    expect(second.slice(1)).toEqual(first.slice(1));
    expect(second.slice(1)).toContain("Si no pertenece a ninguna otra comunidad, también se eliminará su cuenta de Conluz.");
  });

  it("UI-MBR-047 keeps Eliminar disabled while the removal runs", async () => {
    const u = userEvent.setup();
    const router = serve(ROSTER, { remove: () => new Promise(() => {}) });
    await renderPage();

    const dialog = await openFromMenu(u, "Nico Sinpuntos", "Eliminar", REMOVE_TITLE);
    await u.click(within(dialog).getByRole("button", { name: "Eliminar" }));

    await waitFor(() => expect(requestsTo(router, "DELETE", removeUrl("u-nico"))).toHaveLength(1));
    expect(await within(dialog).findByRole("button", { name: "Eliminar" })).toBeDisabled();
  });

  it.each([
    [
      "UI-MBR-015",
      NICO_NOT_OWNER,
      "Este miembro es titular de puntos de suministro en esta comunidad. Si quieres que deje de tener acceso, suspéndelo. Para eliminarlo, cambia antes el titular de sus puntos de suministro.",
    ],
    [
      "UI-MBR-029",
      rosterRow("u-pablo", "Nico Sinpuntos", {
        ...ACCEPTED,
        role: "COMMUNITY_ADMIN",
        ownsSupplies: false,
        capabilities: buildMembershipCapabilities({ canUpdateRole: true, canDelete: true }),
      }),
      "Este administrador es titular de puntos de suministro en esta comunidad. Si quieres que deje de tener acceso, primero cámbiale el rol a miembro y después suspéndelo. Para eliminarlo, cambia antes el titular de sus puntos de suministro.",
    ],
  ])("%s is the fallback for a 409 that arrives although ownsSupplies was false", async (_, row, message) => {
    const u = userEvent.setup();
    serve([row, OLGA_OWNER], {
      remove: () => {
        throw restError(409, "MEMBERSHIP_OWNS_SUPPLIES");
      },
    });
    await renderPage();

    const dialog = await openFromMenu(u, "Nico Sinpuntos", "Eliminar", REMOVE_TITLE);
    await u.click(within(dialog).getByRole("button", { name: "Eliminar" }));

    await waitFor(() => expect(mockErrorDispatch).toHaveBeenCalledWith(message));
  });
});

describe("the suspension and reactivation confirmations", () => {
  it("UI-MBR-049 states what stops, what continues and that it is reversible, and the supplies of an owner", async () => {
    const u = userEvent.setup();
    serve();
    await renderPage();

    const dialog = await openFromMenu(u, "Olga Titular", "Suspender", SUSPEND_TITLE);
    expect(sentencesOf(dialog)).toEqual([
      `¿Suspender a Olga Titular en ${COMMUNITY_NAME}?`,
      ...SUSPENSION_SENTENCES,
      SUPPLY_SENTENCE,
    ]);
  });

  it("UI-MBR-049 leaves the supply sentence out for a member who owns none", async () => {
    const u = userEvent.setup();
    serve();
    await renderPage();

    const dialog = await openFromMenu(u, "Nico Sinpuntos", "Suspender", SUSPEND_TITLE);
    expect(sentencesOf(dialog)).toEqual([`¿Suspender a Nico Sinpuntos en ${COMMUNITY_NAME}?`, ...SUSPENSION_SENTENCES]);
  });

  it("UI-MBR-049 says the active invitation link is revoked, only for a pending member who has one", async () => {
    const u = userEvent.setup();
    serve();
    await renderPage();

    const linked = await openFromMenu(u, "Pepa Enlace", "Suspender", SUSPEND_TITLE);
    expect(sentencesOf(linked)).toEqual([`¿Suspender a Pepa Enlace en ${COMMUNITY_NAME}?`, ...SUSPENSION_SENTENCES, LINK_SENTENCE]);
    await u.click(within(linked).getByRole("button", { name: "Cancelar" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());

    const lapsed = await openFromMenu(u, "Luis Caducado", "Suspender", SUSPEND_TITLE);
    expect(within(lapsed).queryByText(LINK_SENTENCE)).not.toBeInTheDocument();
    await u.click(within(lapsed).getByRole("button", { name: "Cancelar" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());

    const accepted = await openFromMenu(u, "Nico Sinpuntos", "Suspender", SUSPEND_TITLE);
    expect(within(accepted).queryByText(LINK_SENTENCE)).not.toBeInTheDocument();
  });

  it("UI-MBR-049 tells to resend the invitation after reactivating a pending member, and only then", async () => {
    const u = userEvent.setup();
    serve();
    await renderPage();

    const pending = await openFromMenu(u, "Sara Pendiente", "Reactivar", REACTIVATE_TITLE);
    expect(sentencesOf(pending)).toEqual([
      `¿Reactivar a Sara Pendiente en ${COMMUNITY_NAME}?`,
      REACTIVATION_SENTENCE,
      RESEND_SENTENCE,
    ]);
    await u.click(within(pending).getByRole("button", { name: "Cancelar" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());

    const accepted = await openFromMenu(u, "Tomás Suspendido", "Reactivar", REACTIVATE_TITLE);
    expect(sentencesOf(accepted)).toEqual([`¿Reactivar a Tomás Suspendido en ${COMMUNITY_NAME}?`, REACTIVATION_SENTENCE]);
  });
});

describe("suspending and reactivating a member without access to the platform (#483)", () => {
  const LINK_BACK_SENTENCE = "Se anulará su enlace para volver a entrar. Si le reactivas, tendrás que invitarle a volver.";
  const INVITE_BACK_SENTENCE = "Después, invítale a volver para que pueda entrar en Conluz.";

  // Accepted, and invited once before accepting: that invitation is history (MEM-009).
  const CLOSED = { ...ACCEPTED, invitedAt: "2025-12-01T10:00:00Z", accessClosed: true };
  const LINK_BACK = { invitationExpiresAt: "2026-10-08T10:00:00Z" };
  const ROCIO_LINKED = rosterRow("u-rocio", "Rocío Vuelta", { ...CLOSED, ...LINK_BACK });
  const ALBA_UNLINKED = rosterRow("u-alba", "Alba Fuera", CLOSED);
  const DIEGO_SUSPENDED = rosterRow("u-diego", "Diego Desactivado", { ...CLOSED, enabled: false });
  const DORA_SUSPENDED_LINKED = rosterRow("u-dora", "Dora Desactivada", { ...CLOSED, ...LINK_BACK, enabled: false });
  const CLOSED_ROSTER = [
    ROCIO_LINKED,
    ALBA_UNLINKED,
    DIEGO_SUSPENDED,
    DORA_SUSPENDED_LINKED,
    PEPA_LINKED,
    NICO_NOT_OWNER,
    SARA_PENDING_SUSPENDED,
    TOMAS_SUSPENDED,
  ];

  async function sentencesFrom(u: User, name: string, item: string, title: string) {
    const dialog = await openFromMenu(u, name, item, title);
    const sentences = sentencesOf(dialog);
    await u.click(within(dialog).getByRole("button", { name: "Cancelar" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    return sentences;
  }

  it("UI-MBR-049 says suspending revokes an access-closed member's link back, only while they have one", async () => {
    const u = userEvent.setup();
    serve(CLOSED_ROSTER);
    await renderPage("Rocío Vuelta");

    expect(await sentencesFrom(u, "Rocío Vuelta", "Suspender", SUSPEND_TITLE)).toEqual([
      `¿Suspender a Rocío Vuelta en ${COMMUNITY_NAME}?`,
      ...SUSPENSION_SENTENCES,
      LINK_BACK_SENTENCE,
    ]);
    expect(await sentencesFrom(u, "Alba Fuera", "Suspender", SUSPEND_TITLE)).toEqual([
      `¿Suspender a Alba Fuera en ${COMMUNITY_NAME}?`,
      ...SUSPENSION_SENTENCES,
    ]);
  });

  it("UI-MBR-049 keeps a pending member's link sentence, and gives an accepted member neither, beside access-closed rows", async () => {
    const u = userEvent.setup();
    serve(CLOSED_ROSTER);
    await renderPage("Rocío Vuelta");

    expect(await sentencesFrom(u, "Pepa Enlace", "Suspender", SUSPEND_TITLE)).toEqual([
      `¿Suspender a Pepa Enlace en ${COMMUNITY_NAME}?`,
      ...SUSPENSION_SENTENCES,
      LINK_SENTENCE,
    ]);
    expect(await sentencesFrom(u, "Nico Sinpuntos", "Suspender", SUSPEND_TITLE)).toEqual([
      `¿Suspender a Nico Sinpuntos en ${COMMUNITY_NAME}?`,
      ...SUSPENSION_SENTENCES,
    ]);
  });

  it("UI-MBR-049 tells to invite back an access-closed member after reactivating them, with a link or without", async () => {
    const u = userEvent.setup();
    serve(CLOSED_ROSTER);
    await renderPage("Rocío Vuelta");

    expect(await sentencesFrom(u, "Diego Desactivado", "Reactivar", REACTIVATE_TITLE)).toEqual([
      `¿Reactivar a Diego Desactivado en ${COMMUNITY_NAME}?`,
      REACTIVATION_SENTENCE,
      INVITE_BACK_SENTENCE,
    ]);
    expect(await sentencesFrom(u, "Dora Desactivada", "Reactivar", REACTIVATE_TITLE)).toEqual([
      `¿Reactivar a Dora Desactivada en ${COMMUNITY_NAME}?`,
      REACTIVATION_SENTENCE,
      INVITE_BACK_SENTENCE,
    ]);
  });

  it("UI-MBR-049 keeps a pending member's resend sentence on reactivation, and gives an accepted member neither, beside access-closed rows", async () => {
    const u = userEvent.setup();
    serve(CLOSED_ROSTER);
    await renderPage("Rocío Vuelta");

    expect(await sentencesFrom(u, "Sara Pendiente", "Reactivar", REACTIVATE_TITLE)).toEqual([
      `¿Reactivar a Sara Pendiente en ${COMMUNITY_NAME}?`,
      REACTIVATION_SENTENCE,
      RESEND_SENTENCE,
    ]);
    expect(await sentencesFrom(u, "Tomás Suspendido", "Reactivar", REACTIVATE_TITLE)).toEqual([
      `¿Reactivar a Tomás Suspendido en ${COMMUNITY_NAME}?`,
      REACTIVATION_SENTENCE,
    ]);
  });
});
