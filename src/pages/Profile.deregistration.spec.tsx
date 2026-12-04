import "@testing-library/jest-dom";
import type { FC } from "react";
import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { useLocation } from "react-router";
import type { QueryClient } from "@tanstack/react-query";
import App from "../App";
import { CommunityRole } from "../hooks/permissions";
import { useAuth } from "../context/auth.context";
import { createAppQueryClient } from "../queryClient";
import { buildCommunity, buildCurrentUser, buildPlatformCapabilities } from "../test/fixtures";
import { renderWithProviders } from "../test/renderWithProviders";
import { routeRequests, type RequestRouter } from "../test/requestRouter";
import type { CurrentUserResponse, RestErrorDetailCode } from "../api/models";

/**
 * Deregistering from the platform in the profile (#483, UI-PRF-005), against
 * the real route table.
 *
 * Tier 2: the subject includes what happens to the session after the 204 --
 * that it ends locally, lands on the login page and sends nothing more -- so
 * the production query client and the real generated hooks run, and only the
 * transport is replaced. A request the router does not serve fails the test.
 */
const CURRENT_USER = "/api/v1/users/current";
const COMMUNITIES = "/api/v1/communities";
const DEREGISTER = "/api/v1/users/current/deregister";
const PASSWORD = "mi contraseña de siempre";

const { mockCustomInstance } = vi.hoisted(() => ({ mockCustomInstance: vi.fn() }));

// Spread the original: the harness's AuthProvider uses AXIOS_INSTANCE from this module.
vi.mock(import("../http/custom-instance"), async (importOriginal) => ({
  ...(await importOriginal()),
  customInstance: (config) => mockCustomInstance(config),
}));

const COMMUNITY_A = buildCommunity({ id: "community-a", name: "Comunidad Solar Norte" });
const COMMUNITY_B = buildCommunity({ id: "community-b", name: "Comunidad Río Sur" });

const MEMBER = buildCurrentUser({
  id: "user-1",
  fullName: "Ana Sánchez",
  personalId: "11111111H",
  memberships: { "community-a": CommunityRole.COMMUNITY_ADMIN, "community-b": CommunityRole.COMMUNITY_MEMBER },
});

const PLATFORM_ADMIN = buildCurrentUser({
  ...MEMBER,
  isPlatformAdmin: true,
  platformCapabilities: buildPlatformCapabilities(),
});

const CONSEQUENCES =
  "Dejarás de poder entrar en Conluz y se borrarán tu contraseña y tu email de acceso. Si eras miembro de alguna comunidad, tus datos como miembro de la comunidad se conservarán. Para volver a entrar, necesitarás una nueva invitación.";

const PathOutput: FC = () => <output aria-label="path">{useLocation().pathname}</output>;
const TokenOutput: FC = () => <output aria-label="token">{useAuth() ?? "none"}</output>;

/** The production client and handlers, minus retries, so a failure is final at once. */
function appClientWithoutRetries(): QueryClient {
  const client = createAppQueryClient();
  const defaults = client.getDefaultOptions();
  client.setDefaultOptions({
    ...defaults,
    queries: { ...defaults.queries, retry: false },
    mutations: { ...defaults.mutations, retry: false },
  });
  return client;
}

function refusal(status: number, code: RestErrorDetailCode, params?: Record<string, string>, headers = {}) {
  return Object.assign(new Error(`HTTP ${status}`), {
    response: {
      status,
      headers,
      data: { status, message: "refused", errors: [{ message: "refused", code, ...(params ? { params } : {}) }] },
    },
  });
}

/** A response the test settles when it chooses. */
function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

function serve(currentUser: CurrentUserResponse, deregister: () => unknown): RequestRouter {
  const router = routeRequests([
    { method: "GET", url: CURRENT_USER, respond: () => currentUser },
    { method: "GET", url: COMMUNITIES, respond: () => [COMMUNITY_A, COMMUNITY_B] },
    // What the layout reads for the active community, and the first-time rule (#237) for its supplies.
    { method: "GET", url: `${COMMUNITIES}/${COMMUNITY_A.id}`, respond: () => COMMUNITY_A },
    { method: "GET", url: `/api/v1/users/${MEMBER.id}/supplies`, respond: () => [] },
    { method: "POST", url: DEREGISTER, respond: deregister },
  ]);
  mockCustomInstance.mockImplementation(router.handle);
  return router;
}

async function renderProfile() {
  window.history.replaceState(null, "", "/profile");
  const rendered = renderWithProviders(
    <>
      <App />
      <PathOutput />
      <TokenOutput />
    </>,
    { browserHistory: true, token: "a-token", activeCommunityId: "community-a", queryClient: appClientWithoutRetries() },
  );
  await screen.findByRole("heading", { level: 1, name: "Mi perfil" });
  await screen.findByRole("button", { name: "Darme de baja de la plataforma" });
  return rendered;
}

const deregisterBodies = (router: RequestRouter) =>
  router.requests.filter((request) => request.url === DEREGISTER).map((request) => request.data);

/** Lets every pending query, effect and lazy mount run, so a request that is coming has been sent. */
const settle = () => act(() => new Promise((resolve) => setTimeout(resolve, 50)));

async function openDialog(u: ReturnType<typeof userEvent.setup>) {
  await u.click(screen.getByRole("button", { name: "Darme de baja de la plataforma" }));
  return screen.findByRole("dialog", { name: "Darme de baja de la plataforma" });
}

async function confirmWith(u: ReturnType<typeof userEvent.setup>, dialog: HTMLElement, password = PASSWORD) {
  await u.type(within(dialog).getByLabelText(/Contraseña actual/), password);
  await u.click(within(dialog).getByRole("button", { name: "Darme de baja" }));
}

const passwordField = (dialog: HTMLElement) => within(dialog).getByLabelText(/Contraseña actual/) as HTMLInputElement;

// App.tsx loads every page on demand: loading the ones these tests reach up
// front keeps a test from paying their transform inside its own timeout.
beforeAll(async () => {
  await Promise.all([import("./Profile"), import("./auth/Login")]);
});

beforeEach(() => {
  mockCustomInstance.mockReset();
});

describe("deregistering from the platform (#483)", () => {
  it("UI-PRF-005 offers 'Darme de baja de la plataforma' last on the profile, below a divider, in the error colour", async () => {
    serve(MEMBER, () => undefined);
    await renderProfile();

    const button = screen.getByRole("button", { name: "Darme de baja de la plataforma" });
    expect(button).toHaveClass("MuiButton-colorError");
    // Last of the profile's controls, after "Guardar cambios", with a divider between them.
    const panelButtons = screen
      .getAllByRole("button")
      .filter((b) => ["Guardar cambios", "Darme de baja de la plataforma"].includes(b.textContent ?? ""));
    expect(panelButtons.map((b) => b.textContent)).toEqual(["Guardar cambios", "Darme de baja de la plataforma"]);
    const divider = button.closest("div")?.previousElementSibling;
    expect(divider).toHaveClass("MuiDivider-root");
  });

  it("UI-PRF-005 asks for the current password, says what happens, and keeps 'Darme de baja' disabled while the password is empty", async () => {
    const u = userEvent.setup();
    const router = serve(MEMBER, () => undefined);
    await renderProfile();

    const dialog = await openDialog(u);
    expect(within(dialog).getByText(CONSEQUENCES)).toBeInTheDocument();
    const field = passwordField(dialog);
    expect(field).toHaveAttribute("type", "password");
    expect(field).toHaveAttribute("autocomplete", "current-password");
    const confirm = within(dialog).getByRole("button", { name: "Darme de baja" });
    expect(confirm).toBeDisabled();

    await u.type(field, PASSWORD);
    expect(confirm).toBeEnabled();
    expect(deregisterBodies(router)).toEqual([]);
  });

  it.each([
    ["a member", MEMBER],
    ["a platform admin", PLATFORM_ADMIN],
  ])("UI-PRF-005 tells %s what happens in the same words, and nothing more", async (_, caller) => {
    const u = userEvent.setup();
    serve(caller, () => undefined);
    await renderProfile();

    const dialog = await openDialog(u);
    expect(within(dialog).getByRole("note").textContent).toBe(CONSEQUENCES);
  });

  it("UI-PRF-005 keeps 'Darme de baja' disabled and the dialog open while the request is in flight", async () => {
    const u = userEvent.setup();
    const response = deferred<undefined>();
    serve(MEMBER, () => response.promise);
    await renderProfile();

    const dialog = await openDialog(u);
    await confirmWith(u, dialog);

    await waitFor(() => expect(within(dialog).getByRole("button", { name: "Darme de baja" })).toBeDisabled());
    expect(within(dialog).getByRole("button", { name: "Cancelar" })).toBeDisabled();
    await u.keyboard("{Escape}");
    expect(screen.getByRole("dialog", { name: "Darme de baja de la plataforma" })).toBeInTheDocument();

    await act(async () => response.resolve(undefined));
  });

  it("UI-PRF-005 on 204 sends the password, ends the session with no further request, and the login page says so", async () => {
    const u = userEvent.setup();
    const router = serve(MEMBER, () => undefined);
    await renderProfile();

    const dialog = await openDialog(u);
    await confirmWith(u, dialog);

    expect(await screen.findByText("Te has dado de baja de Conluz.")).toBeInTheDocument();
    expect(screen.getByRole("status", { name: "path" })).toHaveTextContent("/login");
    expect(screen.getByRole("status", { name: "token" })).toHaveTextContent("none");
    expect(deregisterBodies(router)).toEqual([{ password: PASSWORD }]);

    const sentBefore = router.requests.length;
    await settle();
    expect(router.requests.slice(sentBefore)).toEqual([]);
    // The deregistration was the last request: no logout, no refetch of the current user.
    expect(router.requests.at(-1)?.url).toBe(DEREGISTER);
  });

  it("UI-PRF-005 on a wrong password says so on the field, clears it, and keeps the dialog open", async () => {
    const u = userEvent.setup();
    serve(MEMBER, () => {
      throw refusal(400, "USER_CURRENT_PASSWORD_INCORRECT");
    });
    await renderProfile();

    const dialog = await openDialog(u);
    await confirmWith(u, dialog);

    expect(await within(dialog).findByText("La contraseña no es correcta.")).toBeInTheDocument();
    expect(passwordField(dialog)).toHaveValue("");
    expect(passwordField(dialog)).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByRole("dialog", { name: "Darme de baja de la plataforma" })).toBeInTheDocument();
    // The open dialog hides the page from assistive technology, the outputs included.
    expect(screen.getByRole("status", { name: "token", hidden: true })).toHaveTextContent("a-token");
  });

  it("UI-PRF-005 on a 401 ends the session as expired, not as deregistered", async () => {
    const u = userEvent.setup();
    serve(MEMBER, () => {
      throw Object.assign(new Error("HTTP 401"), { response: { status: 401, data: { status: 401, errors: [] } } });
    });
    await renderProfile();

    const dialog = await openDialog(u);
    await confirmWith(u, dialog);

    expect(await screen.findByText("Sesión expirada, por favor vuelve al login")).toBeInTheDocument();
    expect(screen.getByRole("status", { name: "path" })).toHaveTextContent("/login");
    expect(screen.getByRole("status", { name: "token" })).toHaveTextContent("none");
    expect(screen.queryByText("Te has dado de baja de Conluz.")).not.toBeInTheDocument();
  });

  it.each<[string, () => Error, string]>([
    [
      "too many failed attempts, with the wait as the change-password page words it",
      () => refusal(429, "AUTH_TOO_MANY_FAILED_ATTEMPTS", { retryAfterSeconds: "840" }),
      "Demasiados intentos fallidos. Vuelve a intentarlo dentro de 14 minutos.",
    ],
    [
      "the last platform admin",
      () => refusal(409, "USER_LAST_PLATFORM_ADMIN"),
      "Eres el único administrador de la plataforma. Pide a otro que lo sea antes de darte de baja.",
    ],
    [
      "the last active admin of one of the person's communities, named",
      () => refusal(409, "MEMBERSHIP_LAST_ACTIVE_ADMIN", { communityId: "community-b" }),
      "Eres el único administrador activo de Comunidad Río Sur. Nombra a otro antes de darte de baja.",
    ],
    [
      "the last active admin of a community the page cannot name",
      () => refusal(409, "MEMBERSHIP_LAST_ACTIVE_ADMIN", { communityId: "community-unknown" }),
      "Eres el único administrador activo de una de tus comunidades. Nombra a otro antes de darte de baja.",
    ],
    [
      "a catalogued code, in the catalogue's words",
      () => refusal(403, "USER_PASSWORD_CHANGE_REQUIRED"),
      "Por seguridad, debes cambiar tu contraseña antes de continuar.",
    ],
    [
      "any other refusal without a code",
      () => Object.assign(new Error("HTTP 500"), { response: { status: 500, data: { status: 500, errors: [] } } }),
      "No se ha podido completar la baja. Por favor, inténtalo más tarde.",
    ],
  ])("UI-PRF-005 on %s says so in the dialog, keeps it open and keeps the password", async (_, error, message) => {
    const u = userEvent.setup();
    serve(MEMBER, () => {
      throw error();
    });
    await renderProfile();

    const dialog = await openDialog(u);
    await confirmWith(u, dialog);

    expect(await within(dialog).findByRole("alert")).toHaveTextContent(message);
    expect(passwordField(dialog)).toHaveValue(PASSWORD);
    expect(screen.getByRole("dialog", { name: "Darme de baja de la plataforma" })).toBeInTheDocument();
    // The open dialog hides the page from assistive technology, the outputs included.
    expect(screen.getByRole("status", { name: "path", hidden: true })).toHaveTextContent("/profile");
    expect(screen.getByRole("status", { name: "token", hidden: true })).toHaveTextContent("a-token");
  });
});
