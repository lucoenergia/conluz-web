import "@testing-library/jest-dom";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useGetCommunityContact, type getCommunityContact } from "../../api/communities/communities";
import { useGetOperatorContact, type getOperatorContact } from "../../api/info/info";
import { useGetCurrentUser, type getCurrentUser } from "../../api/users/users";
import type { CurrentUserResponse } from "../../api/models";
import { buildContactChannel, buildCurrentUser } from "../../test/fixtures";
import { query } from "../../test/queryState";
import { renderWithProviders } from "../../test/renderWithProviders";
import { NoCommunityPage } from "./NoCommunityPage";

/**
 * The no-community screen of a caller whose communities suspended them
 * (UI-ENT-008, #480): one notice per suspended community, and its contact,
 * read-only, in an overlay read with that community's id.
 */
vi.mock(import("../../api/communities/communities"), async (importOriginal) => ({
  ...(await importOriginal()),
  useGetCommunityContact: vi.fn(),
}));
vi.mock(import("../../api/info/info"), async (importOriginal) => ({
  ...(await importOriginal()),
  useGetOperatorContact: vi.fn(),
}));
vi.mock(import("../../api/users/users"), async (importOriginal) => ({
  ...(await importOriginal()),
  useGetCurrentUser: vi.fn(),
}));

const NORTE = { id: "community-norte", name: "Norte Sol" };
const SUR = { id: "community-sur", name: "Sur Renovable" };

const notice = (name: string) =>
  `Tu acceso a ${name} está suspendido. Si crees que es un error, contacta con quien gestiona tu comunidad.`;

const CHANNELS = [
  buildContactChannel({ type: "EMAIL", label: "Correo de la junta", value: "junta@nortesol.test" }),
  buildContactChannel({ type: "PHONE", label: "Atención", value: "+34 600 111 222" }),
];

function signIn(user: CurrentUserResponse) {
  vi.mocked(useGetCurrentUser).mockReturnValue(query.success<typeof getCurrentUser>(user));
}

const SUSPENDED_TWICE = buildCurrentUser({
  id: "u-suspended",
  memberships: {},
  suspendedMemberships: [{ community: NORTE }, { community: SUR }],
});

const renderPage = () => renderWithProviders(<NoCommunityPage />, { token: "a-token", route: "/no-community" });

beforeEach(() => {
  vi.mocked(useGetOperatorContact).mockReset().mockReturnValue(query.disabled());
  vi.mocked(useGetCommunityContact)
    .mockReset()
    .mockReturnValue(query.success<typeof getCommunityContact>({ channels: CHANNELS }));
});

describe("NoCommunityPage", () => {
  it("says the account belongs to no community when nothing is suspended", () => {
    signIn(buildCurrentUser({ memberships: {} }));
    renderPage();

    expect(
      screen.getByText(
        "Tu cuenta no pertenece a ninguna comunidad energética. Contacta con un administrador para solicitar acceso.",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Ver contacto/ })).not.toBeInTheDocument();
  });

  it("UI-ENT-008 tells, for each suspended community, that access is suspended and whom to ask", () => {
    signIn(SUSPENDED_TWICE);
    renderPage();

    const notes = screen.getAllByRole("note");
    expect(notes.map((note) => within(note).getByText(/^Tu acceso a/).textContent)).toEqual([
      notice(NORTE.name),
      notice(SUR.name),
    ]);
    expect(within(notes[0]).getByRole("button", { name: "Ver contacto de Norte Sol" })).toHaveTextContent("Ver contacto");
    expect(within(notes[1]).getByRole("button", { name: "Ver contacto de Sur Renovable" })).toBeInTheDocument();
    expect(screen.queryByText(/no pertenece a ninguna comunidad/)).not.toBeInTheDocument();
    // Nothing of the community is read before the caller asks for it.
    expect(vi.mocked(useGetCommunityContact)).not.toHaveBeenCalled();
  });

  it("UI-ENT-008 opens the chosen community's contact read-only, read with its id, and closing leaves the page as it was", async () => {
    const u = userEvent.setup();
    signIn(SUSPENDED_TWICE);
    renderPage();

    const opener = screen.getByRole("button", { name: "Ver contacto de Sur Renovable" });
    await u.click(opener);
    const dialog = await screen.findByRole("dialog", { name: "Contacto" });

    expect(vi.mocked(useGetCommunityContact)).toHaveBeenCalledWith(SUR.id);
    expect(vi.mocked(useGetCommunityContact)).not.toHaveBeenCalledWith(NORTE.id);
    expect(within(dialog).getByText(`Comunidad · ${SUR.name}`)).toBeInTheDocument();
    expect(within(dialog).getByText("junta@nortesol.test")).toBeInTheDocument();
    // Read-only, and nothing that leads into the community.
    expect(within(dialog).queryByRole("textbox")).not.toBeInTheDocument();
    expect(within(dialog).queryByRole("button", { name: /Editar|Añadir|Eliminar|Guardar/ })).not.toBeInTheDocument();
    for (const link of within(dialog).queryAllByRole("link")) {
      expect(link.getAttribute("href")).toMatch(/^(mailto|tel):/);
    }

    await u.click(within(dialog).getByRole("button", { name: "Cerrar" }));
    await waitFor(() => expect(screen.queryByRole("dialog", { hidden: true })).not.toBeInTheDocument());
    expect(screen.getAllByRole("note")).toHaveLength(2);
    await waitFor(() => expect(opener).toHaveFocus());
  });

  it("UI-ENT-008 shows UI-CTU-003's instruction, with the operator below, when the community has no channels", async () => {
    const u = userEvent.setup();
    signIn(SUSPENDED_TWICE);
    vi.mocked(useGetCommunityContact).mockReturnValue(query.success<typeof getCommunityContact>({ channels: [] }));
    vi.mocked(useGetOperatorContact).mockReturnValue(
      query.success<typeof getOperatorContact>({
        contact: { name: "Operador de Conluz", email: "soporte@conluz.test", phone: null, notes: null, schedule: null },
      }),
    );
    renderPage();

    await u.click(screen.getByRole("button", { name: "Ver contacto de Norte Sol" }));
    const dialog = await screen.findByRole("dialog", { name: "Contacto" });

    expect(
      within(dialog).getByText("Si necesitas ayuda, contacta con quien gestiona tu comunidad energética."),
    ).toBeInTheDocument();
    expect(within(dialog).getByText("soporte@conluz.test")).toBeInTheDocument();
    expect(vi.mocked(useGetOperatorContact)).toHaveBeenCalledWith({ query: { enabled: true } });
  });

  it("UI-ENT-008 does not ask for the operator while the community has channels", async () => {
    const u = userEvent.setup();
    signIn(SUSPENDED_TWICE);
    renderPage();

    await u.click(screen.getByRole("button", { name: "Ver contacto de Norte Sol" }));
    await screen.findByRole("dialog", { name: "Contacto" });

    expect(vi.mocked(useGetOperatorContact)).not.toHaveBeenCalledWith({ query: { enabled: true } });
  });
});
