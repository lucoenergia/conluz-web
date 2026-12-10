import "@testing-library/jest-dom";
import { describe, expect, test } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "../../../test/renderWithProviders";
import {
  CoefficientObservationResponseStatus,
  LeavingObservationResponseStatus,
  SharingAnomalyResponseType,
} from "../../../api/models";
import { ObservedSharingHelp } from "./ObservedSharingHelp";
import { ANOMALY_TYPE_LABEL, COEFFICIENT_STATUS_LABEL, LEAVING_STATUS_LABEL } from "./observedSharingLabels";

async function openHelp() {
  const user = userEvent.setup();
  renderWithProviders(<ObservedSharingHelp />);
  await user.click(screen.getByRole("button", { name: "Cómo leer el reparto observado" }));
  return { user, dialog: await screen.findByRole("dialog", { name: "Cómo leer el reparto observado" }) };
}

/** A section's terms with their meanings, in the order it lists them. */
const entries = (section: HTMLElement) =>
  within(section)
    .getAllByRole("term")
    .map((term) => [term.textContent, term.nextElementSibling?.textContent]);

const terms = (section: HTMLElement) => entries(section).map(([term]) => term);

describe("ObservedSharingHelp", () => {
  test("UI-AGR-038: the link 'Cómo leer el reparto observado' opens the dialog of the same name, with its four sections", async () => {
    const { dialog } = await openHelp();

    expect(within(dialog).getAllByRole("heading", { level: 3 }).map((heading) => heading.textContent)).toEqual([
      "Términos",
      "Estados de los coeficientes",
      "Estados de las salidas del reparto",
      "Anomalías",
    ]);
  });

  test("UI-AGR-038: defines the terms the figures rest on", async () => {
    const { dialog } = await openHelp();

    expect(entries(within(dialog).getByRole("region", { name: "Términos" }))).toEqual([
      ["β registrada", "el coeficiente guardado en el acuerdo."],
      [
        "β esperada",
        "el coeficiente registrado del punto en el acuerdo al que se atribuye la anomalía (0 si no tiene coeficiente en él).",
      ],
      [
        "β observada",
        "la parte de la producción de la planta que el punto recibió según Datadis, como mediana de sus días medibles.",
      ],
      [
        "Anomalía sin acuerdo",
        "Conluz asigna cada anomalía al acuerdo que Datadis muestra aplicado para ese punto cuando la anomalía empieza. Si empieza antes de que se observe ningún acuerdo aplicado para el punto (por ejemplo, con datos anteriores al primer acuerdo, o con datos erróneos), no hay acuerdo al que asignarla y no tiene β esperada.",
      ],
      [
        "Día medible",
        "un día con datos completos del punto y de la planta en Datadis, en el que la planta produjo al menos 12 kWh (o 0,5 kWh por kWp si es más). Solo estos días se usan para comparar; no indica que el día sea correcto o incorrecto. Por eso un periodo tiene menos días medibles que días naturales: se descartan los días de poca producción (sobre todo en invierno) y los días sin datos completos.",
      ],
      [
        "Periodo de aplicación del acuerdo",
        "desde la fecha en que Datadis lo ve aplicado en la mayoría de puntos hasta el día antes de que se aplique el siguiente acuerdo, o hasta el último dato disponible. La producción no atribuida se calcula sobre sus días medibles. Sus fechas se muestran junto a los días medibles.",
      ],
      [
        "Periodo de cada punto",
        "desde la fecha en que Datadis ve aplicado el coeficiente de ese punto hasta el final del periodo del acuerdo. Si el punto se ve aplicado antes que el resto, su periodo es más largo; si no tiene fecha observada, es el del acuerdo. Sus fechas se muestran junto a los días medibles.",
      ],
      [
        "Producción no atribuida (1 − Σβ)",
        "de toda la energía que produjo la planta en los días medibles en que se aplicaba el acuerdo, la parte que Datadis no muestra en ningún punto con datos. Σβ es la suma de lo que recibieron los puntos. Su desglose, en puntos porcentuales (pp) de la producción, la reparte así:" +
          "Sin datos: La energía que le correspondía por su β registrada en los días en que Datadis no tiene sus datos, en puntos de la producción de la planta del periodo. Debajo: cuántos días son y qué parte de la producción cayó en ellos." +
          "Le faltó (+) / le sobró (−): En los días con datos, la energía que le correspondía por su β registrada menos la que recibió, en puntos de la producción de la planta del periodo. Positivo: recibió de menos. Negativo: recibió de más." +
          "Aporte: Lo que el punto suma a la producción no atribuida: Sin datos + Le faltó. El total de esta columna es la producción no atribuida." +
          "Resto de puntos: la suma de los puntos que no llegan a 0,05 pp en ninguna de las dos columnas;" +
          "Sin registrar o no observable: La parte del acuerdo que no está registrada para ningún punto, o que es de puntos que el análisis no puede observar." +
          "Total: La suma de cada columna. El total de Aporte es la producción no atribuida. Si la cifra total es negativa, algún dato de Datadis es erróneo.",
      ],
      [
        "Días incompletos",
        "los días del periodo analizado en que Datadis no tiene datos de un punto para todas las horas, contados desde su primer dato publicado. Se listan para todo el periodo analizado, no solo para el de un acuerdo. Explican la parte sin datos de la producción no atribuida.",
      ],
      ["Horas sin datos", "las horas de esos días que no tienen ningún dato publicado en Datadis."],
      [
        "Sale del reparto",
        "un punto que no está en este acuerdo, o que pasa a 0 % después de tener más de 0 en el acuerdo anterior.",
      ],
      [
        "Activación legal",
        "la fecha desde la que el acuerdo debe aplicarse según la Orden TED/1247/2021: si el fichero se envía del día 1 al 10 de un mes, el día 1 del mes siguiente; si se envía a partir del día 11, el día 1 del mes posterior al siguiente. La fecha de envío registrada debe ser la del último fichero que la distribuidora aceptó: si rechazó uno y se volvió a enviar, registra la del envío aceptado.",
      ],
    ]);
  });

  test("UI-AGR-038: lists the agreement's period and each supply's period after 'Día medible', before the unattributed production", async () => {
    const { dialog } = await openHelp();

    expect(terms(within(dialog).getByRole("region", { name: "Términos" })).slice(4, 7)).toEqual([
      "Día medible",
      "Periodo de aplicación del acuerdo",
      "Periodo de cada punto",
    ]);
  });

  test("UI-AGR-038: 'Día medible' says why a period has fewer measurable days than calendar days", async () => {
    const { dialog } = await openHelp();

    const [, meaning] = entries(within(dialog).getByRole("region", { name: "Términos" })).find(([term]) => term === "Día medible")!;

    expect(meaning).toMatch(
      /Por eso un periodo tiene menos días medibles que días naturales: se descartan los días de poca producción \(sobre todo en invierno\) y los días sin datos completos\.$/,
    );
  });

  test("UI-AGR-038: lists every coefficient status of the client, under the label the view shows it with", async () => {
    const { dialog } = await openHelp();
    const section = within(dialog).getByRole("region", { name: "Estados de los coeficientes" });

    expect(terms(section)).toEqual(
      Object.values(CoefficientObservationResponseStatus).map((status) => COEFFICIENT_STATUS_LABEL[status]),
    );
    expect(entries(section)).toContainEqual([
      "No distinguible",
      "tiene el mismo valor que el coeficiente anterior, así que en Datadis no se ve cuándo cambió. La fecha que se muestra es una propuesta.",
    ]);
  });

  test("UI-AGR-038: lists every leaving status of the client, under the label the view shows it with", async () => {
    const { dialog } = await openHelp();
    const section = within(dialog).getByRole("region", { name: "Estados de las salidas del reparto" });

    expect(terms(section)).toEqual(
      Object.values(LeavingObservationResponseStatus).map((status) => LEAVING_STATUS_LABEL[status]),
    );
    expect(entries(section)).toContainEqual([
      "Salida · misma fecha",
      "Datadis muestra que el punto deja de recibir su coeficiente anterior desde la fecha de fin registrada.",
    ]);
  });

  test("UI-AGR-038: lists every anomaly type of the client, under the label the view shows it with", async () => {
    const { dialog } = await openHelp();
    const section = within(dialog).getByRole("region", { name: "Anomalías" });

    expect([...terms(section)].sort()).toEqual(
      Object.values(SharingAnomalyResponseType)
        .map((type) => ANOMALY_TYPE_LABEL[type])
        .sort(),
    );
    expect(entries(section)).toContainEqual([
      "Coeficiente no registrado",
      "el punto recibe un porcentaje que no coincide con ninguno de sus coeficientes registrados.",
    ]);
  });

  test("UI-AGR-038: explains an early and a late application against the legal activation date", async () => {
    const { dialog } = await openHelp();
    const section = within(dialog).getByRole("region", { name: "Anomalías" });

    expect(entries(section)).toEqual(
      expect.arrayContaining([
        [
          "Aplicado antes de plazo",
          "Datadis muestra el coeficiente, o la salida del reparto, aplicado antes de la fecha de activación legal del acuerdo. Puede indicar que la fecha de envío registrada no es correcta: revísala antes de reclamar.",
        ],
        [
          "Aplicado tarde",
          "Datadis muestra el coeficiente, o la salida del reparto, aplicado después de la fecha de activación legal del acuerdo, o aún sin aplicar cuando esa fecha ya pasó.",
        ],
      ]),
    );
  });

  test("UI-AGR-038: 'Activación legal' says how the date follows from the sent date, and which sent date to record", async () => {
    const { dialog } = await openHelp();

    const [, meaning] = entries(within(dialog).getByRole("region", { name: "Términos" })).find(([term]) => term === "Activación legal")!;

    expect(meaning).toContain("según la Orden TED/1247/2021");
    expect(meaning).toContain("si el fichero se envía del día 1 al 10 de un mes, el día 1 del mes siguiente");
    expect(meaning).toContain("si se envía a partir del día 11, el día 1 del mes posterior al siguiente");
    expect(meaning).toContain("La fecha de envío registrada debe ser la del último fichero que la distribuidora aceptó");
  });

  test("UI-AGR-038: every term has a meaning", async () => {
    const { dialog } = await openHelp();

    for (const [term, meaning] of entries(dialog)) {
      expect(meaning, `${term} has no meaning`).toMatch(/\S/);
    }
  });

  test("UI-AGR-038: closes with 'Cerrar', the one control of that name", async () => {
    const { user, dialog } = await openHelp();

    expect(screen.getAllByRole("button", { name: "Cerrar" })).toHaveLength(1);
    await user.click(within(dialog).getByRole("button", { name: "Cerrar" }));

    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  test("UI-AGR-039: 'Producción no atribuida (1 − Σβ)' says a negative share means wrong data", async () => {
    const { dialog } = await openHelp();

    expect(entries(within(dialog).getByRole("region", { name: "Términos" }))).toContainEqual([
      "Producción no atribuida (1 − Σβ)",
      expect.stringContaining("Si la cifra total es negativa, algún dato de Datadis es erróneo."),
    ]);
  });

  test("UI-AGR-038: explains the unattributed production's breakdown, its columns and sign, the share not registered or not observable, and the data gaps", async () => {
    const { dialog } = await openHelp();
    const glossary = Object.fromEntries(entries(within(dialog).getByRole("region", { name: "Términos" })));
    const breakdown = glossary["Producción no atribuida (1 − Σβ)"];

    for (const part of ["Sin datos:", "Le faltó (+) / le sobró (−):", "Aporte:", "Resto de puntos:", "Sin registrar o no observable:", "Total:"]) {
      expect(breakdown, part).toContain(part);
    }
    expect(breakdown).toContain("Positivo: recibió de menos. Negativo: recibió de más.");
    expect(breakdown).toContain("Si la cifra total es negativa, algún dato de Datadis es erróneo.");
    expect(breakdown).not.toMatch(/\bresto\b\. Cerca de 0/);
    expect(glossary["Días incompletos"]).toMatch(/^los días del periodo analizado en que Datadis no tiene datos de un punto para todas las horas/);
    expect(glossary["Horas sin datos"]).toBe("las horas de esos días que no tienen ningún dato publicado en Datadis.");
  });

  test("UI-AGR-038: defines 'Anomalía sin acuerdo' as its InfoHint does", async () => {
    const { dialog } = await openHelp();
    const glossary = Object.fromEntries(entries(within(dialog).getByRole("region", { name: "Términos" })));

    expect(glossary["Anomalía sin acuerdo"]).toBe(
      "Conluz asigna cada anomalía al acuerdo que Datadis muestra aplicado para ese punto cuando la anomalía empieza. Si empieza antes de que se observe ningún acuerdo aplicado para el punto (por ejemplo, con datos anteriores al primer acuerdo, o con datos erróneos), no hay acuerdo al que asignarla y no tiene β esperada.",
    );
  });
});
