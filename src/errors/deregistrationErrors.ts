import type { RestError } from "../api/models";
import { classifyAuthError } from "./authErrors";

/**
 * Why a deregistration from the platform was refused (#483, ACC-025), in the
 * terms the confirmation acts on. A wrong password and the throttle are the
 * change-password page's, read by the same classifier; the two last-admin
 * refusals are the deregistration's own. Only the status, the code and the
 * community id are read: never the request, so no password travels through here.
 */
export type DeregistrationFailure =
  | { kind: "currentPasswordIncorrect" }
  | { kind: "throttled"; retryAfterSeconds: number | null }
  | { kind: "unauthorized" }
  | { kind: "lastPlatformAdmin" }
  | { kind: "lastActiveAdmin"; communityId: string | null }
  | { kind: "other"; error: unknown };

export function classifyDeregistrationError(error: unknown): DeregistrationFailure {
  const auth = classifyAuthError(error);
  if (auth.kind === "currentPasswordIncorrect" || auth.kind === "throttled" || auth.kind === "unauthorized") {
    return auth;
  }
  const detail = (error as { response?: { data?: RestError } } | null | undefined)?.response?.data?.errors?.[0];
  if (detail?.code === "USER_LAST_PLATFORM_ADMIN") return { kind: "lastPlatformAdmin" };
  if (detail?.code === "MEMBERSHIP_LAST_ACTIVE_ADMIN") {
    const communityId = detail.params?.communityId;
    return { kind: "lastActiveAdmin", communityId: typeof communityId === "string" && communityId ? communityId : null };
  }
  return { kind: "other", error };
}

/** The wrong password, shown on the password field. */
export const DEREGISTRATION_PASSWORD_INCORRECT_MESSAGE = "La contraseña no es correcta.";

export const LAST_PLATFORM_ADMIN_DEREGISTRATION_MESSAGE =
  "Eres el único administrador de la plataforma. Pide a otro que lo sea antes de darte de baja.";

/**
 * The community the person is the last active admin of, by name when it is
 * one of theirs the page knows, and otherwise without naming it.
 */
export function lastActiveAdminDeregistrationMessage(communityName: string | undefined): string {
  return `Eres el único administrador activo de ${communityName ?? "una de tus comunidades"}. Nombra a otro antes de darte de baja.`;
}

/** Any other refusal without a catalogued code or a server message. */
export const DEREGISTRATION_FAILED_MESSAGE = "No se ha podido completar la baja. Por favor, inténtalo más tarde.";
