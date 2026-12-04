import { describe, expect, it } from "vitest";
import {
  conduitThickness,
  easeOut,
  heroMotion,
  interpolate,
  particleDiameter,
  particleSpeed,
  todayView,
  type AvailableView,
  type HeroMode,
} from "./todayState";
import { available, slot, slots, withoutData } from "./todayEnergy.testData";

const asAvailable = (view: ReturnType<typeof todayView>): AvailableView => {
  if (view.kind !== "available") throw new Error(`expected an available view, got ${view.kind}`);
  return view;
};

const NOTE = "Datos del inversor de la planta. Pueden diferir un poco de los que publica la distribuidora.";

describe("conduitThickness", () => {
  it("UI-TDY-006 is the 3 px minimum at 0 kW", () => {
    expect(conduitThickness(0)).toBe(3);
  });

  it("UI-TDY-006 follows 3 + 3.2·log₂(1 + P/0.25) at 0.25 kW and at 1 kW", () => {
    expect(conduitThickness(0.25)).toBeCloseTo(6.2, 10);
    expect(conduitThickness(1)).toBeCloseTo(3 + 3.2 * Math.log2(5), 10);
    expect(conduitThickness(1)).toBeCloseTo(10.43, 2);
  });

  it("UI-TDY-006 is clamped to 14 px from 4 kW up, the same for every supply", () => {
    expect(conduitThickness(4)).toBe(14);
    expect(conduitThickness(12.5)).toBe(14);
    expect(conduitThickness(250)).toBe(14);
  });
});

describe("particleSpeed", () => {
  it("UI-TDY-009 moves particles at about 85 px/s for 1.05 kW", () => {
    expect(particleSpeed(1.05)).toBeCloseTo(85.36, 1);
  });

  it("UI-TDY-009 is clamped to 14 px/s at and below 0 kW, and to 120 px/s for a very large power", () => {
    expect(particleSpeed(0)).toBe(14);
    expect(particleSpeed(-1)).toBe(14);
    expect(particleSpeed(1000)).toBe(120);
    expect(particleSpeed(12.5)).toBe(120);
  });

  it("UI-TDY-009 grows with the power on one absolute scale, so 0.2 kW never moves like 2 kW", () => {
    const powers = [0.05, 0.2, 0.5, 1, 2, 3];
    const speeds = powers.map(particleSpeed);
    speeds.slice(1).forEach((speed, index) => expect(speed).toBeGreaterThan(speeds[index]));
    expect(particleSpeed(2) - particleSpeed(0.2)).toBeGreaterThan(50);
  });
});

describe("interpolate", () => {
  it("UI-TDY-009 starts at the current value and reaches the new one at 600 ms, then stays there", () => {
    expect(interpolate(4, 10, 0)).toBe(4);
    expect(interpolate(4, 10, 600)).toBe(10);
    expect(interpolate(4, 10, 900)).toBe(10);
  });

  it("UI-TDY-009 moves monotonically towards the target, up and down", () => {
    const times = [0, 50, 150, 300, 450, 599, 600];
    const rising = times.map((ms) => interpolate(3, 14, ms));
    const falling = times.map((ms) => interpolate(14, 3, ms));
    rising.slice(1).forEach((value, index) => expect(value).toBeGreaterThan(rising[index]));
    falling.slice(1).forEach((value, index) => expect(value).toBeLessThan(falling[index]));
  });

  it("UI-TDY-009 eases out: past halfway at half the time, and the curve is clamped to [0, 1]", () => {
    expect(interpolate(0, 10, 300)).toBeGreaterThan(5);
    expect(easeOut(0.5)).toBeGreaterThan(0.5);
    expect(easeOut(-1)).toBe(0);
    expect(easeOut(2)).toBe(1);
  });
});

describe("particleDiameter", () => {
  it("UI-TDY-009 is 0.42 of the thickness, never under 2.5 px", () => {
    expect(particleDiameter(3)).toBe(2.5);
    expect(particleDiameter(14)).toBeCloseTo(5.88, 10);
  });
});

describe("heroMotion", () => {
  const base = { animated: true, mode: "flowing" as HeroMode, powerKW: 1.2, stale: false, reducedMotion: false, visible: true };

  it("UI-TDY-010 runs particles only while power flows, fresh, animated, without reduced motion and visible", () => {
    expect(heroMotion(base)).toBe("run");
  });

  it("UI-TDY-010 drains, never runs, at 0 kW, with no current power or in any mode that is not flowing", () => {
    for (const input of [
      { powerKW: 0 },
      { powerKW: null },
      { mode: "idle" as HeroMode, powerKW: 0 },
      { mode: "idle" as HeroMode, powerKW: null },
      { mode: "waiting" as HeroMode, powerKW: null },
      { mode: "unavailable" as HeroMode, powerKW: null },
    ]) {
      expect(heroMotion({ ...base, ...input })).toBe("drain");
    }
  });

  it("UI-TDY-010 freezes on stale data, whether power flows or not", () => {
    for (const powerKW of [1.2, 0, null]) {
      expect(heroMotion({ ...base, powerKW, stale: true })).toBe("frozen");
      expect(heroMotion({ ...base, powerKW, stale: true, visible: false })).toBe("frozen");
    }
  });

  it("UI-TDY-011 freezes under reduced motion and when the hero is not animated, in every mode", () => {
    for (const mode of ["flowing", "idle", "waiting", "unavailable"] as HeroMode[]) {
      for (const powerKW of [1.2, 0, null]) {
        expect(heroMotion({ ...base, mode, powerKW, reducedMotion: true })).toBe("frozen");
        expect(heroMotion({ ...base, mode, powerKW, animated: false })).toBe("frozen");
        expect(heroMotion({ ...base, mode, powerKW, reducedMotion: true, visible: false })).toBe("frozen");
      }
    }
  });

  it("UI-TDY-011 pauses while the page is hidden, whether it would run or drain", () => {
    expect(heroMotion({ ...base, visible: false })).toBe("paused");
    expect(heroMotion({ ...base, powerKW: 0, visible: false })).toBe("paused");
    expect(heroMotion({ ...base, mode: "idle", powerKW: null, visible: false })).toBe("paused");
  });
});

describe("todayView", () => {
  it("UI-TDY-004 maps NO_DATA_TODAY to the not-started state, waiting", () => {
    expect(todayView(withoutData("NO_DATA_TODAY"))).toEqual({
      kind: "withoutData",
      heroMode: "waiting",
      title: "La planta aún no ha empezado a producir hoy",
      text: "En cuanto empiece, aquí verás la energía que te llega. Los datos se actualizan cada 5 minutos.",
      contactLink: null,
    });
  });

  it("UI-TDY-004 maps NOT_AVAILABLE to the not-connected state, with the plant unavailable", () => {
    expect(todayView(withoutData("NOT_AVAILABLE"))).toMatchObject({
      kind: "withoutData",
      heroMode: "unavailable",
      title: "Tu planta aún no envía datos de hoy",
      contactLink: null,
    });
  });

  it("UI-TDY-004 maps NO_COEFFICIENT_TODAY to the no-coefficient state, with the community's contact", () => {
    expect(todayView(withoutData("NO_COEFFICIENT_TODAY"))).toMatchObject({
      kind: "withoutData",
      heroMode: "waiting",
      title: "Hoy no te corresponde energía en este punto",
      contactLink: "/community/contact",
    });
  });

  it("UI-TDY-012 maps OUT_OF_COMMUNITY_TODAY to a neutral state, without the community's contact", () => {
    expect(todayView(withoutData("OUT_OF_COMMUNITY_TODAY"))).toEqual({
      kind: "withoutData",
      heroMode: "unavailable",
      title: "Este punto no está en la comunidad hoy",
      text: "Está dado de baja en la comunidad, así que hoy no le corresponde parte de la producción.",
      contactLink: null,
    });
  });

  it("UI-TDY-004 AVAILABLE with power flows, with both figures and the current power on the curve mark", () => {
    const view = asAvailable(
      todayView(available({ currentAssignedPowerKW: 0.48, assignedEnergyKWh: 3.456, lastUpdatedAt: "2026-11-12T13:40:00+01:00", stale: false })),
    );

    expect(view.heroMode).toBe("flowing");
    expect(view.statusSentence).toBe("Ahora te llegan 0,48 kW de la planta de la comunidad.");
    expect(view.currentFigure).toEqual({ label: "Te llega ahora", value: "0,48 kW" });
    expect(view.energyFigure).toEqual({ label: "Energía que te tocó hoy", value: "3,46 kWh" });
    expect(view.nowPowerKW).toBe(0.48);
    expect(view.lastUpdated).toBe("13:40");
    expect(view.staleAt).toBeNull();
    expect(view.staleNotice).toBeNull();
  });

  it("UI-TDY-004 AVAILABLE at 0 kW says the plant is not producing, idle, without the current figure, and the mark reads 0 kW", () => {
    const view = asAvailable(todayView(available({ currentAssignedPowerKW: 0, assignedEnergyKWh: 2.1, stale: false })));

    expect(view.heroMode).toBe("idle");
    expect(view.statusSentence).toBe("La planta no está produciendo ahora. Hoy te llegaron 2,1 kWh.");
    expect(view.currentFigure).toBeNull();
    expect(view.energyFigure.value).toBe("2,1 kWh");
    expect(view.nowPowerKW).toBe(0);
  });

  it("UI-TDY-004 AVAILABLE with no current power is its own state: no data, not 'not producing', and no kW on the mark", () => {
    const view = asAvailable(todayView(available({ currentAssignedPowerKW: null, assignedEnergyKWh: 2.1, stale: false })));

    expect(view.heroMode).toBe("idle");
    expect(view.statusSentence).toBe("Ahora mismo no hay dato de la planta. Hoy te llegaron 2,1 kWh.");
    expect(view.currentFigure).toBeNull();
    expect(view.nowPowerKW).toBeNull();
  });

  it("UI-TDY-004 stale data reads 'a las {hh:mm}', in a neutral notice, and the mark carries no kW", () => {
    const view = asAvailable(
      todayView(available({ currentAssignedPowerKW: 1.25, lastUpdatedAt: "2026-11-12T10:15:00+01:00", stale: true })),
    );

    expect(view.heroMode).toBe("flowing");
    expect(view.staleAt).toBe("10:15");
    expect(view.statusSentence).toBe("A las 10:15 te llegaban 1,25 kW de la planta de la comunidad.");
    expect(view.currentFigure).toEqual({ label: "Te llegaba a las 10:15", value: "1,25 kW" });
    expect(view.staleNotice).toBe(
      "Sin datos nuevos desde las 10:15. Lo seguimos intentando cada 5 minutos; las cifras y la curva llegan hasta esa hora.",
    );
    expect(view.nowPowerKW).toBeNull();
  });

  it("UI-TDY-005 shows the β line as a percentage with at most 2 decimals and one % sign", () => {
    expect(asAvailable(todayView(available({ partitionCoefficient: 0.0425 }))).coefficientLine).toBe(
      "Te corresponde el 4,25\u00A0% de la producción de la planta.",
    );
    expect(asAvailable(todayView(available({ partitionCoefficient: 0.123456 }))).coefficientLine).toBe(
      "Te corresponde el 12,35\u00A0% de la producción de la planta.",
    );
  });

  it("UI-TDY-005 hides the β line when the coefficient is null (several plants) or 0", () => {
    expect(asAvailable(todayView(available({ partitionCoefficient: null }))).coefficientLine).toBeNull();
    expect(asAvailable(todayView(available({ partitionCoefficient: 0 }))).coefficientLine).toBeNull();
  });

  it("UI-TDY-005 adds the gap sentence to the inverter note only when the curve has a null point", () => {
    const withGap = available({ assignedPowerCurve: [...slots("08:00", "08:10", 0.5), slot("08:15", null), slot("08:20", 0.5)] });
    const withoutGap = available({ assignedPowerCurve: slots("08:00", "08:20", 0.5) });

    expect(asAvailable(todayView(withGap)).note).toBe(`${NOTE} La cifra de hoy incluye los ratos sin dato de la curva.`);
    expect(asAvailable(todayView(withoutGap)).note).toBe(NOTE);
  });
});
