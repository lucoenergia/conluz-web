import type { MembershipResponse } from "../../api/models";
import type { Action } from "../../hooks/actions";
import { outcomeFromResource } from "../../hooks/permissions";

/** The three top-level states of a membership (#275). */
export type MembershipStatus = "active" | "pending" | "suspended";

/** Where a pending membership stands with its invitation (#331). */
export type PendingStatus = "invitationSent" | "noEmail" | "notInvited" | "invitationLapsed";

/** The one sub-status of an active membership: its member closed their own access to the platform (#483). */
export type ActiveStatus = "accessClosed";

/** A membership's status, with its pending or active sub-status when it has one. */
export type DerivedMembershipStatus =
  | { status: "active"; pending: null; active: ActiveStatus | null }
  | { status: "suspended"; pending: null; active: null }
  | { status: "pending"; pending: PendingStatus; active: null };

/**
 * Whether the row reports `accessClosed`. A community admin's row
 * (`CommunityAdminResponse`) does not carry it, and an absent one counts as
 * false, so those rows derive as before.
 */
type AccessClosedField = Partial<Pick<MembershipResponse, "accessClosed">>;

/** What the derived status reads of a row. */
export type MembershipStatusFields = Pick<
  MembershipResponse,
  "enabled" | "acceptedAt" | "invitedAt" | "invitationExpiresAt" | "contactEmail"
> &
  AccessClosedField;

/**
 * An accepted membership whose member closed their own access to the platform
 * (lucoenergia/conluz#674, MEM-044): still a member, unable to log in until
 * invited back. The backend never reports it on a pending membership; the
 * acceptance is checked as well so a pending row can never be read as one.
 */
export function isAccessClosed(
  membership: Pick<MembershipResponse, "acceptedAt"> & AccessClosedField,
): boolean {
  return membership.acceptedAt !== null && membership.accessClosed === true;
}

/**
 * The one status a membership shows, and the one the status filter matches
 * (#331). The contract has no status field, so it is derived, first match wins:
 *
 * 1. Suspended: an invitation to a disabled membership always fails.
 * 2. Active without access to the platform: accepted, and its member closed
 *    their own access (#483). Still a member, so still active.
 * 3. Active: accepted.
 * 4. Pending, and of the pending:
 *    - a link that can still be used, since the member can still accept it,
 *      email or not;
 *    - no contact email, since no send can succeed;
 *    - never invited;
 *    - invited, with no usable link: expired and revoked look the same in the
 *      contract, and both are resent.
 */
export function membershipStatusOf(membership: MembershipStatusFields): DerivedMembershipStatus {
  if (!membership.enabled) return { status: "suspended", pending: null, active: null };
  if (isAccessClosed(membership)) return { status: "active", pending: null, active: "accessClosed" };
  if (membership.acceptedAt !== null) return { status: "active", pending: null, active: null };
  if (membership.invitationExpiresAt !== null) return { status: "pending", pending: "invitationSent", active: null };
  if (membership.contactEmail === null) return { status: "pending", pending: "noEmail", active: null };
  if (membership.invitedAt === null) return { status: "pending", pending: "notInvited", active: null };
  return { status: "pending", pending: "invitationLapsed", active: null };
}

/** The label of each status and sub-status, wherever it is shown or offered. */
export const STATUS_LABELS: Record<MembershipStatus | PendingStatus | ActiveStatus, string> = {
  active: "Activo",
  accessClosed: "Activo · Sin acceso a la plataforma",
  suspended: "Suspendido",
  pending: "Pendiente",
  invitationSent: "Invitación enviada",
  noEmail: "Sin email",
  notInvited: "Sin invitar",
  invitationLapsed: "Invitación caducada o revocada",
};

/** The label a row shows: its sub-status, or its status. */
export function statusLabelOf(derived: DerivedMembershipStatus): string {
  return STATUS_LABELS[derived.pending ?? derived.active ?? derived.status];
}

/**
 * Where a pending membership's invitation stands, or null once it is accepted.
 *
 * No clock is read: the backend sends `invitationExpiresAt` only while the link
 * can still be used, and null once it has expired, been revoked or been used.
 * So a link that is not active but was sent (`invitedAt`) expired or was revoked.
 */
export type InvitationState =
  | { kind: "never" }
  | { kind: "active"; expiresAt: string }
  | { kind: "lapsed" };

export function invitationStateOf(
  membership: Pick<MembershipResponse, "acceptedAt" | "invitedAt" | "invitationExpiresAt">,
): InvitationState | null {
  if (membership.acceptedAt !== null) return null;
  if (membership.invitedAt === null) return { kind: "never" };
  if (membership.invitationExpiresAt !== null) return { kind: "active", expiresAt: membership.invitationExpiresAt };
  return { kind: "lapsed" };
}

/** What the status and invitation rules read of a row: a roster row and a community admin both carry it. */
export type MembershipState = Pick<MembershipResponse, "enabled" | "acceptedAt" | "invitedAt" | "invitationExpiresAt"> &
  AccessClosedField;

/**
 * The invitation writes a row's caller was handed, by the names the action
 * hooks use. A community admin's row has no first invitation to send: inviting
 * an admin registers and sends in one step (#276).
 */
interface InvitationRowActions<Invite, Resend, Revoke> {
  invite?: Invite;
  resendInvitation?: Resend;
  revokeInvitation?: Revoke;
}

export interface InvitationActions<Invite = never, Resend = never, Revoke = never> {
  invite?: Invite;
  resend?: Resend;
  revoke?: Revoke;
}

/**
 * Which invitation writes apply to this row: the capability, then the state,
 * never one standing in for the other. Resolved once, so the menu item, its
 * confirmation and the handler cannot disagree.
 *
 * - "Invitar" sends the first invitation: pending, enabled, never invited.
 * - "Reenviar" sends a new link to one invited before, active or not.
 * - "Revocar enlace" only while a link is active, suspended or not.
 *
 * An access-closed row (#483) is accepted, so `invitationStateOf` has nothing
 * to say about it, and its `invitedAt` only records the invitation it once
 * accepted. Its own branch reads the link alone: with none, the first write
 * invites the member back ("Invitar a volver", `sendInvitation`); with one,
 * it is resent or revoked as on a pending row (MEM-009 to MEM-011).
 */
export function invitationActionsFor<Invite = never, Resend = never, Revoke = never>(
  membership: MembershipState | null | undefined,
  actions: InvitationRowActions<Invite, Resend, Revoke>,
): InvitationActions<Invite, Resend, Revoke> {
  if (membership && isAccessClosed(membership)) {
    const activeLink = membership.invitationExpiresAt !== null;
    return {
      invite: membership.enabled && !activeLink ? actions.invite : undefined,
      resend: membership.enabled && activeLink ? actions.resendInvitation : undefined,
      revoke: activeLink ? actions.revokeInvitation : undefined,
    };
  }
  const state = membership ? invitationStateOf(membership) : null;
  if (!membership || !state) return {};
  return {
    invite: membership.enabled && state.kind === "never" ? actions.invite : undefined,
    resend: membership.enabled && state.kind !== "never" ? actions.resendInvitation : undefined,
    revoke: state.kind === "active" ? actions.revokeInvitation : undefined,
  };
}

/**
 * What the suspension and reactivation confirmations say of a row's invitation
 * (UI-MBR-049): whose invitation it is, and whether its link can still be used,
 * which suspending revokes and reactivating does not issue again (MEM-043).
 */
export interface SuspensionInvitation {
  kind: "pending" | "accessClosed";
  activeLink: boolean;
}

/**
 * The row's invitation as the suspension and reactivation confirmations read
 * it, or null for an accepted row, which has none to speak of. An access-closed
 * row (#483) is read as `invitationActionsFor` reads it, by its link alone:
 * `invitationStateOf` says nothing of an accepted row.
 */
export function suspensionInvitationOf(membership: MembershipState): SuspensionInvitation | null {
  if (isAccessClosed(membership)) return { kind: "accessClosed", activeLink: membership.invitationExpiresAt !== null };
  const state = invitationStateOf(membership);
  return state && { kind: "pending", activeLink: state.kind === "active" };
}

/** The suspend or reactivate a row offers, and which of the two it is. */
export type StatusToggle = { action: Action<[], boolean>; isSuspending: boolean } | undefined;

/**
 * Suspend or reactivate, never both. A caller who may do either is granted
 * both halves of the pair, so the row's own `enabled` picks the one that
 * applies -- resolved once, so the menu item, its confirmation and the handler
 * cannot disagree about which was chosen.
 */
export function statusToggleFor(
  membership: Pick<MembershipResponse, "enabled"> | null | undefined,
  actions: { enable?: Action<[], boolean>; disable?: Action<[], boolean> },
): StatusToggle {
  if (!membership) return undefined;
  if (membership.enabled) return actions.disable && { action: actions.disable, isSuspending: true };
  return actions.enable && { action: actions.enable, isSuspending: false };
}

/** What the selection for a send or resend reads of a row (#328). */
export type InvitationSelectionFields = Pick<
  MembershipResponse,
  "enabled" | "acceptedAt" | "contactEmail" | "capabilities"
> &
  AccessClosedField;

/**
 * Pending or access-closed (#483), enabled, and the caller may invite it: a
 * missing capability counts as false. Both are a membership the community
 * still wants its member to accept (MEM-015), and the selected send invites
 * either (MEM-037).
 */
const isInvitableAwaitingAcceptance = (membership: InvitationSelectionFields) =>
  (membership.acceptedAt === null || isAccessClosed(membership)) &&
  membership.enabled &&
  outcomeFromResource(membership.capabilities, "canInvite").state === "allowed";

/**
 * Whether a row can be selected for a send or resend (#328): pending or
 * access-closed (#483), enabled, with a contact email, and its own
 * `canInvite`. The backend decides each person again and answers per person;
 * this only keeps out the rows it would refuse for a reason the roster
 * already shows.
 */
export function isSelectableForInvitation(membership: InvitationSelectionFields): boolean {
  return isInvitableAwaitingAcceptance(membership) && membership.contactEmail !== null;
}

/**
 * A row that would be selectable but has no contact email: it is shown
 * unselectable, with that reason, since no send to it can succeed.
 */
export function lacksContactEmailToInvite(membership: InvitationSelectionFields): boolean {
  return isInvitableAwaitingAcceptance(membership) && membership.contactEmail === null;
}

/**
 * Whether the selected send resends this member's invitation rather than
 * sending a first one, which is how the confirmation groups them (#328). A
 * pending row is resent once it has been invited. An access-closed row was
 * always invited once, before it accepted, so only a link it can still use
 * makes it a resend; without one it is sent a new invitation, as
 * "Invitar a volver" does (#483, MEM-009, MEM-037).
 */
export function sendsAsResend(
  membership: Pick<MembershipResponse, "acceptedAt" | "invitedAt" | "invitationExpiresAt"> & AccessClosedField,
): boolean {
  return isAccessClosed(membership) ? membership.invitationExpiresAt !== null : membership.invitedAt !== null;
}

/**
 * Why no row of the roster can be selected for a send or resend, for a
 * community where the caller may invite (#328); null when some row can.
 */
export function invitationSelectionEmptyReason(memberships: readonly InvitationSelectionFields[]): string | null {
  if (memberships.length === 0 || memberships.some(isSelectableForInvitation)) return null;
  if (memberships.every((m) => m.acceptedAt !== null && !isAccessClosed(m))) {
    return "Todos los miembros han aceptado ya la invitación: no hay nadie a quien invitar.";
  }
  if (memberships.some(lacksContactEmailToInvite)) {
    return "Ningún miembro pendiente o sin acceso a la plataforma tiene email de contacto. Añádelo desde «Editar ficha» para poder invitarlo.";
  }
  return "No hay ningún miembro pendiente o sin acceso a la plataforma al que puedas enviar la invitación.";
}
