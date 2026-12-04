/**
 * What a suspended person is told about each community that suspended them
 * (UI-ENT-008, #480): that their access is suspended, and whom to ask.
 */
export const suspendedAccessText = (communityName: string) =>
  `Tu acceso a ${communityName} está suspendido. Si crees que es un error, contacta con quien gestiona tu comunidad.`;

/**
 * The same, under the community's name in the community switch, whose
 * "Acceso suspendido" heading already says it is suspended.
 */
export const SUSPENDED_ACCESS_NOTE = "Si crees que es un error, contacta con quien gestiona tu comunidad.";

/** What the control does, shown on it; its accessible name adds the community (viewContactLabel). */
export const VIEW_CONTACT = "Ver contacto";

/** The accessible name of the control that opens a suspended community's contact. */
export const viewContactLabel = (communityName: string) => `Ver contacto de ${communityName}`;
