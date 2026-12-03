import type { SupplyTimeSeriesPurgeResponse, SupplyTimeSeriesPurgeResponseFailedSourcesItem } from "../api/models";

/** Each source a deleted supply's data may remain in, as the admin reads it (#472). */
export const PURGE_SOURCE_LABELS: Readonly<Record<SupplyTimeSeriesPurgeResponseFailedSourcesItem, string>> = {
  DATADIS_CONSUMPTION: "consumo de Datadis",
  DATADIS_PRODUCTION: "producción de Datadis",
  SHELLY: "Shelly",
};

const LIST = new Intl.ListFormat("es", { type: "conjunction" });

/**
 * What a deletion says when its supply is gone but part of its data is not
 * (lucoenergia/conluz#656): `undefined` when the purge was complete. Only the
 * platform's operator can remove what remains, so it asks to contact support.
 */
export function supplyPurgeMessage(cups: string, purge: SupplyTimeSeriesPurgeResponse): string | undefined {
  if (purge.outcome === "COMPLETE") return undefined;
  const sources = purge.failedSources.map((source) => PURGE_SOURCE_LABELS[source] ?? source);
  const what = sources.length > 0 ? `sus datos de ${LIST.format(sources)}` : "todos sus datos";
  return `Se ha eliminado el punto ${cups}, pero no se han podido borrar ${what}. Contacta con soporte para que los borren.`;
}
