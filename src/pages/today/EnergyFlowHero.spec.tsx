import "@testing-library/jest-dom";
import { Profiler } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, screen, within } from "@testing-library/react";
import { renderWithProviders } from "../../test/renderWithProviders";
import { ENERGY_COLORS } from "../../components/EnergyFigures/energyColors";
import { colors } from "../../theme/tokens";
import { EnergyFlowHero, type EnergyFlowHeroProps } from "./EnergyFlowHero";
import { conduitThickness } from "./todayState";

function renderHero(props: Partial<EnergyFlowHeroProps> = {}) {
  renderWithProviders(
    <EnergyFlowHero mode="flowing" powerKW={0.48} plantPowerKW={12.5} supplyLabel="Casa" {...props} />,
  );
  return screen.getByTestId("energy-flow-hero");
}
const conduit = (hero: HTMLElement) => within(hero).getByTestId("conduit");
const chevrons = (hero: HTMLElement) => within(hero).queryAllByTestId("chevron");

describe("EnergyFlowHero", () => {
  it("UI-TDY-006 draws a solid conduit as thick as the absolute scale says for the power", () => {
    const hero = renderHero({ powerKW: 1 });

    expect(conduit(hero)).toHaveAttribute("data-style", "solid");
    const line = conduit(hero).querySelector("line")!;
    expect(Number(line.getAttribute("stroke-width"))).toBeCloseTo(3 + 3.2 * Math.log2(5), 10);
    expect(line).toHaveAttribute("stroke", ENERGY_COLORS.assigned);
  });

  it("UI-TDY-006 draws white chevrons from 7 px of thickness, and none below", () => {
    // 0.25 kW is 6.2 px; 0.5 kW is 3 + 3.2·log₂(3) ≈ 8.07 px.
    expect(chevrons(renderHero({ powerKW: 0.25 }))).toHaveLength(0);
    cleanup();
    const thick = chevrons(renderHero({ powerKW: 0.5 }));
    expect(thick.length).toBeGreaterThan(1);
    thick.forEach((chevron) => expect(chevron).toHaveAttribute("stroke", colors.background.paper));
  });

  it("UI-TDY-006 draws a thin dashed conduit in the inactive border colour when nothing flows", () => {
    for (const props of [
      { mode: "idle", powerKW: 0 },
      { mode: "idle", powerKW: null },
      { mode: "waiting", powerKW: null },
      { mode: "unavailable", powerKW: null },
    ] as const) {
      cleanup();
      const hero = renderHero({ ...props, plantPowerKW: null });
      const line = conduit(hero).querySelector("line")!;
      expect(conduit(hero)).toHaveAttribute("data-style", "dashed");
      expect(line).toHaveAttribute("stroke", colors.border.inactive);
      expect(line).toHaveAttribute("stroke-width", "2");
      expect(line).toHaveAttribute("stroke-dasharray", "4 6");
      expect(conduit(hero).querySelector("polygon")).toHaveAttribute("fill", colors.border.inactive);
      expect(chevrons(hero)).toHaveLength(0);
    }
  });

  it("UI-TDY-006 greys the plant node when the plant sends no data", () => {
    const hero = renderHero({ mode: "unavailable", powerKW: null, plantPowerKW: null });

    expect(within(hero).getByTestId("plant-node")).toHaveAttribute("fill", colors.background.surface);
    expect(within(hero).getByTestId("plant-node")).toHaveAttribute("stroke", colors.border.light);
  });

  it("UI-TDY-005 names the plant node for the community's production, with its power only while there is one", () => {
    const flowing = renderHero({ plantPowerKW: 12.5 });
    expect(within(flowing).getByText("Producción de la comunidad")).toBeInTheDocument();
    expect(within(flowing).getByText("12,5 kW")).toBeInTheDocument();

    cleanup();
    const waiting = renderHero({ mode: "waiting", powerKW: null, plantPowerKW: 12.5 });
    expect(within(waiting).getByText("Producción de la comunidad")).toBeInTheDocument();
    expect(within(waiting).queryByText("12,5 kW")).not.toBeInTheDocument();
  });

  it("UI-TDY-004 is illustrative only: hidden from assistive technology, whose words are the status sentence's", () => {
    const hero = renderHero();

    expect(hero).toHaveAttribute("aria-hidden", "true");
    expect(within(hero).getByText("0,48 kW")).toBeInTheDocument();
    expect(within(hero).getByText("te llegan ahora")).toBeInTheDocument();
  });
});

// The conduit runs from y = 86 on the hero's base canvas (the plant node's edge plus its gap).
const CONDUIT_START = 86;
const FRAME_MS = 16;

/** A `prefers-reduced-motion` that the test answers, and can change while the hero is mounted. */
function stubReducedMotion(initial: boolean) {
  let reduced = initial;
  const listeners = new Set<(event: { matches: boolean }) => void>();
  vi.stubGlobal(
    "matchMedia",
    (query: string) =>
      ({
        get matches() {
          return query.includes("prefers-reduced-motion: reduce") && reduced;
        },
        media: query,
        onchange: null,
        addEventListener: (_: string, listener: (event: { matches: boolean }) => void) => listeners.add(listener),
        removeEventListener: (_: string, listener: (event: { matches: boolean }) => void) => listeners.delete(listener),
        addListener: (listener: (event: { matches: boolean }) => void) => listeners.add(listener),
        removeListener: (listener: (event: { matches: boolean }) => void) => listeners.delete(listener),
        dispatchEvent: () => true,
      }) as unknown as MediaQueryList,
  );
  return (next: boolean) => {
    reduced = next;
    act(() => listeners.forEach((listener) => listener({ matches: next })));
  };
}

let visibility: DocumentVisibilityState = "visible";
function setVisibility(next: DocumentVisibilityState) {
  visibility = next;
  act(() => {
    document.dispatchEvent(new Event("visibilitychange"));
  });
}

const advance = (ms: number) =>
  act(() => {
    vi.advanceTimersByTime(ms);
  });

const particles = (hero: HTMLElement) => within(hero).queryAllByTestId("particle");
/** The centres of the dots drawn now, top to bottom. */
const visibleDots = (hero: HTMLElement) =>
  particles(hero)
    .filter((dot) => dot.getAttribute("visibility") === "visible")
    .map((dot) => Number(dot.getAttribute("cy")))
    .sort((a, b) => a - b);
const lineOf = (hero: HTMLElement) => conduit(hero).querySelector("line")!;
const strokeWidth = (hero: HTMLElement) => Number(lineOf(hero).getAttribute("stroke-width"));

describe("EnergyFlowHero, animated", () => {
  let setReducedMotion: (next: boolean) => void;

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    setReducedMotion = stubReducedMotion(false);
    visibility = "visible";
    Object.defineProperty(document, "visibilityState", { configurable: true, get: () => visibility });
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    Reflect.deleteProperty(document, "visibilityState");
  });

  const props = (overrides: Partial<EnergyFlowHeroProps> = {}): EnergyFlowHeroProps => ({
    mode: "flowing",
    powerKW: 1.05,
    plantPowerKW: 12.5,
    supplyLabel: "Casa",
    animated: true,
    ...overrides,
  });

  function renderAnimated(overrides: Partial<EnergyFlowHeroProps> = {}) {
    const result = renderWithProviders(<EnergyFlowHero {...props(overrides)} />);
    return {
      hero: screen.getByTestId("energy-flow-hero"),
      update: (next: Partial<EnergyFlowHeroProps>) => result.rerender(<EnergyFlowHero {...props(next)} />),
    };
  }

  it("UI-TDY-009 moves white dots towards Tu punto at the speed of the power, with no chevrons", () => {
    const { hero } = renderAnimated({ powerKW: 1.05 });
    advance(FRAME_MS * 2);

    expect(particles(hero).length).toBeGreaterThan(1);
    particles(hero).forEach((dot) => expect(dot).toHaveAttribute("fill", colors.background.paper));
    expect(chevrons(hero)).toHaveLength(0);

    // Dot by dot, positions advance by the same distance: about 85 px/s at 1.05 kW, over 160 ms.
    const before = particles(hero).map((dot) => Number(dot.getAttribute("cy")));
    advance(FRAME_MS * 10);
    const after = particles(hero).map((dot) => Number(dot.getAttribute("cy")));
    const moved = after.map((y, index) => y - before[index]).filter((delta) => delta > 0);
    expect(moved.length).toBeGreaterThan(1);
    moved.forEach((delta) => expect(delta).toBeCloseTo(85.36 * 0.16, 0));
  });

  it("UI-TDY-009 draws dots only on the line, 16 px apart, at a thin and at a thick conduit", () => {
    for (const powerKW of [0.25, 2]) {
      cleanup();
      const { hero } = renderAnimated({ powerKW });
      expect(strokeWidth(hero) < 7).toBe(powerKW === 0.25);
      for (let frame = 0; frame < 40; frame++) {
        advance(FRAME_MS);
        const lineEnd = Number(lineOf(hero).getAttribute("y2"));
        const dots = visibleDots(hero);
        expect(dots.length).toBeGreaterThan(1);
        dots.forEach((y) => {
          expect(y).toBeGreaterThanOrEqual(CONDUIT_START);
          expect(y).toBeLessThanOrEqual(lineEnd);
        });
        dots.slice(1).forEach((y, index) => expect(Math.abs(y - dots[index] - 16)).toBeLessThanOrEqual(0.5));
      }
    }
  });

  it("UI-TDY-009 eases the thickness to a new value over 600 ms, while the figures change at once", () => {
    const { hero, update } = renderAnimated({ powerKW: 0.5 });
    advance(700);
    expect(strokeWidth(hero)).toBeCloseTo(conduitThickness(0.5), 6);

    update({ powerKW: 3 });
    expect(within(hero).getByText("3 kW")).toBeInTheDocument();
    advance(304);
    const halfway = strokeWidth(hero);
    expect(halfway).toBeGreaterThan(conduitThickness(0.5));
    expect(halfway).toBeLessThan(conduitThickness(3));

    advance(304);
    expect(strokeWidth(hero)).toBeCloseTo(conduitThickness(3), 6);
  });

  it("UI-TDY-010 at 0 kW stops emitting, fades the dots in flight and draws the dashed conduit within 1 s", () => {
    const { hero, update } = renderAnimated({ powerKW: 1.05 });
    advance(700);

    update({ mode: "idle", powerKW: 0 });
    let previous = particles(hero).map((dot) => Number(dot.getAttribute("cy")));
    let previousOpacity = 1;
    let elapsed = 0;
    while (conduit(hero).getAttribute("data-style") === "solid") {
      advance(FRAME_MS);
      elapsed += FRAME_MS;
      if (conduit(hero).getAttribute("data-style") !== "solid") break;
      // No dot wraps back to the conduit's start: each only moves on towards Tu punto.
      const now = particles(hero).map((dot) => Number(dot.getAttribute("cy")));
      now.forEach((y, index) => expect(y).toBeGreaterThanOrEqual(previous[index]));
      previous = now;
      const opacity = Number(within(hero).getByTestId("particles").getAttribute("opacity"));
      expect(opacity).toBeLessThanOrEqual(previousOpacity);
      previousOpacity = opacity;
      expect(elapsed).toBeLessThan(1000);
    }

    expect(elapsed).toBeLessThanOrEqual(1000);
    expect(previousOpacity).toBeLessThan(0.1);
    expect(conduit(hero)).toHaveAttribute("data-style", "dashed");
    expect(particles(hero)).toHaveLength(0);
  });

  it("UI-TDY-010 emits again from the current thickness when power comes back before the conduit turns dashed", () => {
    const { hero, update } = renderAnimated({ powerKW: 1.05 });
    advance(700);
    update({ mode: "idle", powerKW: 0 });
    advance(304);
    const drained = strokeWidth(hero);
    expect(drained).toBeLessThan(conduitThickness(1.05));

    update({ mode: "flowing", powerKW: 2 });
    advance(FRAME_MS);
    expect(conduit(hero)).toHaveAttribute("data-style", "solid");
    expect(Number(within(hero).getByTestId("particles").getAttribute("opacity"))).toBe(1);
    const rising = strokeWidth(hero);
    expect(rising).toBeGreaterThanOrEqual(drained);
    expect(rising).toBeLessThan(conduitThickness(2));

    advance(1000);
    expect(conduit(hero)).toHaveAttribute("data-style", "solid");
    expect(strokeWidth(hero)).toBeCloseTo(conduitThickness(2), 6);
  });

  it("UI-TDY-010 grows from the thinnest conduit when power starts after the dashed one", () => {
    const { hero, update } = renderAnimated({ mode: "idle", powerKW: 0 });
    expect(conduit(hero)).toHaveAttribute("data-style", "dashed");

    update({ mode: "flowing", powerKW: 2 });
    expect(strokeWidth(hero)).toBe(3);
    advance(700);
    expect(strokeWidth(hero)).toBeCloseTo(conduitThickness(2), 6);
  });

  it("UI-TDY-010 shows no dot when nothing flows", () => {
    for (const overrides of [
      { mode: "idle", powerKW: 0 },
      { mode: "idle", powerKW: null },
      { mode: "waiting", powerKW: null },
      { mode: "unavailable", powerKW: null },
    ] as const) {
      cleanup();
      const { hero } = renderAnimated(overrides);
      advance(500);
      expect(particles(hero)).toHaveLength(0);
      expect(conduit(hero)).toHaveAttribute("data-style", "dashed");
    }
  });

  it("UI-TDY-010 with stale data, removes the dots at once and keeps the static conduit, chevrons included", () => {
    const { hero, update } = renderAnimated({ powerKW: 1.05 });
    advance(700);
    expect(particles(hero).length).toBeGreaterThan(1);

    update({ powerKW: 1.05, staleAt: "13:05" });
    expect(particles(hero)).toHaveLength(0);
    expect(chevrons(hero).length).toBeGreaterThan(1);
    expect(strokeWidth(hero)).toBeCloseTo(conduitThickness(1.05), 6);
    const frozen = conduit(hero).outerHTML;
    advance(2000);
    expect(conduit(hero).outerHTML).toBe(frozen);

    update({ powerKW: 1.05 });
    advance(FRAME_MS * 2);
    expect(particles(hero).length).toBeGreaterThan(1);
    expect(chevrons(hero)).toHaveLength(0);
  });

  it("UI-TDY-011 under reduced motion, draws exactly the static conduit, and follows the setting at runtime", () => {
    renderWithProviders(<EnergyFlowHero {...props({ animated: false })} />);
    const staticConduit = conduit(screen.getByTestId("energy-flow-hero")).outerHTML;
    cleanup();

    setReducedMotion = stubReducedMotion(true);
    const { hero } = renderAnimated();
    advance(500);
    expect(particles(hero)).toHaveLength(0);
    expect(conduit(hero).outerHTML).toBe(staticConduit);

    setReducedMotion(false);
    advance(FRAME_MS * 2);
    expect(particles(hero).length).toBeGreaterThan(1);

    setReducedMotion(true);
    expect(particles(hero)).toHaveLength(0);
    expect(conduit(hero).outerHTML).toBe(staticConduit);
  });

  it("UI-TDY-011 stops the loop while the page is hidden, and resumes without a jump", () => {
    const { hero } = renderAnimated({ powerKW: 1.05 });
    advance(FRAME_MS * 4);

    setVisibility("hidden");
    expect(vi.getTimerCount()).toBe(0);
    const requestFrame = vi.spyOn(window, "requestAnimationFrame");
    const before = particles(hero).map((dot) => Number(dot.getAttribute("cy")));
    advance(5000);
    expect(requestFrame).not.toHaveBeenCalled();
    expect(particles(hero).map((dot) => Number(dot.getAttribute("cy")))).toEqual(before);

    setVisibility("visible");
    advance(FRAME_MS * 2);
    const after = particles(hero).map((dot) => Number(dot.getAttribute("cy")));
    const moved = after.map((y, index) => y - before[index]).filter((delta) => delta > 0);
    expect(moved.length).toBeGreaterThan(1);
    // One frame's run at most (85 px/s for 16 ms), not five seconds' worth.
    moved.forEach((delta) => expect(delta).toBeLessThan(2));
  });

  it("UI-TDY-011 schedules no frame for a hero mounted while the page is hidden", () => {
    visibility = "hidden";
    renderAnimated({ powerKW: 1.05 });
    expect(vi.getTimerCount()).toBe(0);
  });

  it("UI-TDY-011 runs its frames without re-rendering the hero", () => {
    const commits = vi.fn();
    renderWithProviders(
      <Profiler id="hero" onRender={commits}>
        <EnergyFlowHero {...props()} />
      </Profiler>,
    );
    advance(FRAME_MS * 2);
    const before = commits.mock.calls.length;
    const hero = screen.getByTestId("energy-flow-hero");
    const positions = particles(hero).map((dot) => dot.getAttribute("cy"));

    advance(FRAME_MS * 120);

    expect(particles(hero).map((dot) => dot.getAttribute("cy"))).not.toEqual(positions);
    expect(commits).toHaveBeenCalledTimes(before);
  });

  it("UI-TDY-011 without animated, is the static hero: no dots, chevrons on a thick conduit", () => {
    const { hero } = renderAnimated({ animated: false, powerKW: 1.05 });
    advance(500);
    expect(particles(hero)).toHaveLength(0);
    expect(chevrons(hero).length).toBeGreaterThan(1);
    expect(vi.getTimerCount()).toBe(0);
  });
});
