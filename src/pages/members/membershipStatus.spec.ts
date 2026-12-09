import { describe, expect, it } from "vitest";
import type { MembershipResponse } from "../../api/models";
import { buildMembership } from "../../test/fixtures";
import { invitationActionsFor, membershipStatusOf, statusLabelOf } from "./membershipStatus";

const LINK = { invitedAt: "2026-10-01T10:00:00Z", invitationExpiresAt: "2026-10-08T10:00:00Z" };
const pending = (overrides: Parameters<typeof buildMembership>[0] = {}) =>
  buildMembership({ acceptedAt: null, contactEmail: "ana@example.com", ...overrides });

describe("the status a membership shows (#331)", () => {
  it.each([
    ["a disabled, accepted membership", buildMembership({ enabled: false }), "Suspendido"],
    ["a disabled, pending membership with a usable link", pending({ enabled: false, ...LINK }), "Suspendido"],
    ["an enabled, accepted membership", buildMembership(), "Activo"],
    ["a pending membership with a usable link", pending(LINK), "Invitación enviada"],
    ["a pending membership with a usable link and no email", pending({ ...LINK, contactEmail: null }), "Invitación enviada"],
    ["a pending membership never invited, with no email", pending({ contactEmail: null }), "Sin email"],
    [
      "a pending membership invited before, with no usable link and no email",
      pending({ invitedAt: LINK.invitedAt, contactEmail: null }),
      "Sin email",
    ],
    ["a pending membership never invited, with an email", pending(), "Sin invitar"],
    [
      "a pending membership invited before, with no usable link",
      pending({ invitedAt: LINK.invitedAt }),
      "Invitación caducada o revocada",
    ],
  ])("UI-MBR-030 shows %s as %s", (_, membership, label) => {
    expect(statusLabelOf(membershipStatusOf(membership))).toBe(label);
  });

  it("UI-MBR-030 keeps the top-level status apart from the pending sub-status", () => {
    expect(membershipStatusOf(pending(LINK))).toEqual({ status: "pending", pending: "invitationSent", active: null });
    expect(membershipStatusOf(buildMembership())).toEqual({ status: "active", pending: null, active: null });
    expect(membershipStatusOf(pending({ enabled: false }))).toEqual({ status: "suspended", pending: null, active: null });
  });
});

describe("the status of a member without access to the platform (#483)", () => {
  const closed = (overrides: Parameters<typeof buildMembership>[0] = {}) =>
    buildMembership({ accessClosed: true, contactEmail: "rosa@example.com", ...overrides });

  it.each([
    ["an enabled, access-closed membership", closed(), "Activo · Sin acceso a la plataforma"],
    ["an enabled, access-closed membership with a usable link", closed(LINK), "Activo · Sin acceso a la plataforma"],
    ["a disabled, access-closed membership", closed({ enabled: false }), "Suspendido"],
    ["an enabled, accepted membership that is not access-closed", buildMembership({ accessClosed: false }), "Activo"],
    // The backend never reports it on a pending membership (MEM-044); the page does not trust it there either.
    ["a pending membership reported as access-closed", pending({ accessClosed: true }), "Sin invitar"],
  ])("UI-MBR-030 shows %s as %s", (_, membership, label) => {
    expect(statusLabelOf(membershipStatusOf(membership))).toBe(label);
  });

  it("UI-MBR-030 keeps an access-closed membership active, with its own sub-status", () => {
    expect(membershipStatusOf(closed())).toEqual({ status: "active", pending: null, active: "accessClosed" });
  });

  it("UI-MBR-030 derives a row without the field, as a community admin's row is, as before", () => {
    const withoutField: Partial<MembershipResponse> = buildMembership();
    delete withoutField.accessClosed;
    expect(membershipStatusOf(withoutField as Omit<MembershipResponse, "accessClosed">)).toEqual({ status: "active", pending: null, active: null });
  });
});

describe("the invitation writes an access-closed row offers (#483)", () => {
  const ACTIONS = { invite: "invite", resendInvitation: "resend", revokeInvitation: "revoke" } as const;
  const closed = (overrides: Parameters<typeof buildMembership>[0] = {}) =>
    buildMembership({ accessClosed: true, invitedAt: "2025-12-01T10:00:00Z", ...overrides });

  it.each([
    ["enabled, with no usable link", closed(), { invite: "invite" }],
    ["enabled, with a usable link", closed(LINK), { resend: "resend", revoke: "revoke" }],
    ["disabled, with a usable link", closed({ enabled: false, ...LINK }), { revoke: "revoke" }],
    ["disabled, with no usable link", closed({ enabled: false }), {}],
  ])("UI-MBR-050 offers, on a row %s, only the writes that apply", (_, membership, expected) => {
    const offered = invitationActionsFor(membership, ACTIONS);
    expect(Object.fromEntries(Object.entries(offered).filter(([, action]) => action))).toEqual(expected);
  });

  it("UI-MBR-012 offers nothing on an accepted row that is not access-closed", () => {
    const offered = invitationActionsFor(buildMembership(LINK), ACTIONS);
    expect(Object.values(offered).filter(Boolean)).toEqual([]);
  });
});
