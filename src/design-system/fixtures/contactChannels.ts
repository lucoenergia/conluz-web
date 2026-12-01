import type { ContactChannelResponse } from "../../api/models";
import { buildContactChannel } from "../../test/fixtures";

/**
 * Fictional contact channels. Email addresses use the reserved .example
 * domain; the phone numbers belong to no one in the stories' communities.
 */

/** The channels of a community whose members' page shows one of each kind. */
export const SOL_COMUN_CHANNELS: ContactChannelResponse[] = [
  buildContactChannel({
    type: "PHONE",
    label: "Atención a miembros",
    value: "+34 600 111 222",
    schedule: "Lunes a viernes, de 9:00 a 14:00",
  }),
  buildContactChannel({
    type: "EMAIL",
    label: "Correo de la comunidad",
    value: "hola@solcomun.example",
    notes: "Respondemos en un plazo de 48 horas.",
  }),
  buildContactChannel({
    type: "ADDRESS",
    label: "Oficina",
    value: "Carrer de la Pau 12, 46002 València",
    schedule: "Jueves, de 17:00 a 19:00",
  }),
];

/** A phone channel with both a schedule and notes. */
export const INCIDENTS_PHONE_CHANNEL: ContactChannelResponse = buildContactChannel({
  type: "PHONE",
  label: "Incidencias",
  value: "600 333 444",
  schedule: "Todos los días, de 8:00 a 20:00",
  notes: "Solo para cortes o lecturas que no llegan.",
});

/** An address with neither schedule nor notes. */
export const SOCIAL_PREMISES_ADDRESS_CHANNEL: ContactChannelResponse = buildContactChannel({
  type: "ADDRESS",
  label: "Local social",
  value: "Plaça Major 3, 46900 Torrent",
});

/** Comunidad Energética Sol de la Sierra's office phone, as its admin edits it. */
export const SOL_SIERRA_OFFICE_CHANNEL: ContactChannelResponse = buildContactChannel({
  type: "PHONE",
  label: "Oficina",
  value: "+34 978 710 251",
  schedule: "Lunes a viernes, de 10:00 a 13:00",
  notes: "Si no contestamos, deja un mensaje y te llamamos.",
});

export const SOL_SIERRA_TREASURY_CHANNEL: ContactChannelResponse = buildContactChannel({
  type: "EMAIL",
  label: "Tesorería",
  value: "tesoreria@solsierra.example",
});

export const SOL_SIERRA_PREMISES_CHANNEL: ContactChannelResponse = buildContactChannel({
  type: "ADDRESS",
  label: "Local de la asociación",
  value: "Calle Mayor 12, bajo, 44100 Albarracín (Teruel)",
});

/** Sol de la Sierra's channels in their saved order. */
export const SOL_SIERRA_CHANNELS: ContactChannelResponse[] = [
  SOL_SIERRA_OFFICE_CHANNEL,
  SOL_SIERRA_TREASURY_CHANNEL,
  SOL_SIERRA_PREMISES_CHANNEL,
];
