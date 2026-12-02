import { useCallback, useEffect, useLayoutEffect, useRef, useState, type FC, type ReactNode } from "react";
import { Box, Typography, useMediaQuery } from "@mui/material";
import SolarPowerRoundedIcon from "@mui/icons-material/SolarPowerRounded";
import ElectricMeterIcon from "@mui/icons-material/ElectricMeter";
import { ENERGY_COLORS } from "../../components/EnergyFigures/energyColors";
import { colors, radii } from "../../theme/tokens";
import { formatKilowatts } from "../../utils/formatKilowatts";
import {
  DRAIN_MS,
  MIN_THICKNESS,
  PARTICLE_SPACING,
  conduitThickness,
  heroMotion,
  interpolate,
  particleDiameter,
  particleSpeed,
  type HeroMode,
} from "./todayState";
import {
  CENTER_X,
  CONDUIT_END,
  CONDUIT_START,
  DASH,
  DASHED_ARROWHEAD,
  DASHED_WIDTH,
  HEIGHT,
  NODE_RADIUS,
  PLANT_Y,
  SUPPLY_Y,
  WIDTH,
  arrowheadPoints,
  arrowheadSize,
  chevronHalfWidth,
  chevronPositions,
  conduitLineEnd,
} from "./heroGeometry";
import { PLANT_NODE_LABEL, SUPPLY_NODE_LABEL, flowingCaption, staleCaption, stalePlantPower } from "./todayTexts";

export interface EnergyFlowHeroProps {
  mode: HeroMode;
  /** The power reaching the supply, in kW; null when there is no current value. */
  powerKW: number | null;
  /** The community's production in the same slot, in kW; null hides the plant node's second line. */
  plantPowerKW: number | null;
  /** The supply's name, or its address when it has none. */
  supplyLabel: string;
  /** "13:05": set while the data is stale, so the values read "a las 13:05". */
  staleAt?: string;
  /**
   * Moves particles along a flowing conduit (UI-TDY-009 to UI-TDY-011). Without it, and always
   * under reduced motion or with stale data, the hero is the static drawing.
   */
  animated?: boolean;
}

// The particle pool: enough dots, 16 px apart, to cover the whole conduit with one to spare, so a
// dot wrapped back by the pool's length keeps the spacing with the dots still on the conduit.
const PARTICLE_COUNT = Math.ceil((CONDUIT_END - CONDUIT_START) / PARTICLE_SPACING) + 1;
const POOL_LENGTH = PARTICLE_COUNT * PARTICLE_SPACING;
// A frame longer than this (a stalled tab, a debugger) advances the animation by this much only.
const MAX_FRAME_MS = 100;

/** A position on the base canvas, as a percentage of the hero's box. */
const left = (x: number) => `${(x / WIDTH) * 100}%`;
const top = (y: number) => `${(y / HEIGHT) * 100}%`;

/**
 * Where today's energy comes from and where it goes (UI-TDY-006): the
 * community's plant above, the member's supply below, and a conduit between
 * them whose thickness follows the power on an absolute scale. With no power
 * flowing, or nothing to show yet, the conduit is a thin dashed line. Purely
 * illustrative: every value it shows is also in the status sentence and the
 * figures, so it is hidden from assistive technology.
 */
export const EnergyFlowHero: FC<EnergyFlowHeroProps> = ({ mode, powerKW, plantPowerKW, supplyLabel, staleAt, animated = false }) => {
  const flowing = mode === "flowing" && powerKW !== null && powerKW > 0;
  const reducedMotion = useMediaQuery("(prefers-reduced-motion: reduce)", { noSsr: true });
  // The page's visibility is read by the animation loop itself, so that it never causes a render:
  // here the answer is never "paused".
  const motion = heroMotion({ animated, mode, powerKW, stale: staleAt !== undefined, reducedMotion, visible: true });

  // Whether the animated solid conduit is on screen: from the first frame that flows until its
  // drain ends. And whether this hero has shown the dashed conduit while animated, so that a flow
  // starting from it grows from the thinnest conduit rather than jumping to its thickness.
  const [solidShown, setSolidShown] = useState(false);
  const [fromDashed, setFromDashed] = useState(false);
  if (motion === "run" && !solidShown) setSolidShown(true);
  if (motion === "frozen" && (solidShown || fromDashed)) {
    setSolidShown(false);
    setFromDashed(false);
  }
  if (motion === "drain" && !solidShown && !fromDashed) setFromDashed(true);
  const onDrained = useCallback(() => setSolidShown(false), []);
  const moving = motion === "run" || (motion === "drain" && solidShown);
  const unavailable = mode === "unavailable";
  const plantSecondLine =
    mode === "waiting" || unavailable || plantPowerKW === null
      ? null
      : staleAt
        ? stalePlantPower(formatKilowatts(plantPowerKW), staleAt)
        : formatKilowatts(plantPowerKW);

  return (
    <Box
      aria-hidden
      data-testid="energy-flow-hero"
      data-mode={mode}
      sx={{ position: "relative", width: "100%", maxWidth: 360, aspectRatio: `${WIDTH} / ${HEIGHT}`, mx: "auto" }}
    >
      <Box component="svg" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} sx={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}>
        {moving ? (
          <AnimatedConduit
            targetThickness={flowing ? conduitThickness(powerKW) : MIN_THICKNESS}
            targetSpeed={particleSpeed(flowing ? powerKW : 0)}
            draining={!flowing}
            fromThinnest={fromDashed}
            onDrained={onDrained}
          />
        ) : flowing ? (
          <FlowingConduit powerKW={powerKW} />
        ) : (
          <DashedConduit />
        )}
        <circle
          data-testid="plant-node"
          cx={CENTER_X}
          cy={PLANT_Y}
          r={NODE_RADIUS}
          fill={unavailable ? colors.background.surface : ENERGY_COLORS.assigned}
          stroke={unavailable ? colors.border.light : ENERGY_COLORS.assigned}
          strokeWidth={2}
        />
        <circle
          data-testid="supply-node"
          cx={CENTER_X}
          cy={SUPPLY_Y}
          r={NODE_RADIUS}
          fill={colors.background.paper}
          stroke={colors.text.primary}
          strokeWidth={2}
        />
      </Box>

      <NodeIcon y={PLANT_Y} color={unavailable ? colors.text.placeholder : colors.background.paper}>
        <SolarPowerRoundedIcon sx={{ fontSize: 28 }} />
      </NodeIcon>
      <NodeIcon y={SUPPLY_Y} color={colors.text.primary}>
        <ElectricMeterIcon sx={{ fontSize: 28 }} />
      </NodeIcon>

      <NodeLabel y={PLANT_Y} caption={PLANT_NODE_LABEL} value={plantSecondLine} />
      <NodeLabel y={SUPPLY_Y} caption={SUPPLY_NODE_LABEL} value={supplyLabel} />

      {flowing && (
        <Box
          sx={{
            position: "absolute",
            left: left(CENTER_X),
            top: top((CONDUIT_START + CONDUIT_END) / 2),
            transform: "translate(-50%, -50%)",
            px: 1.5,
            py: 0.5,
            borderRadius: radii.default,
            bgcolor: colors.background.paper,
            border: `1px solid ${colors.border.light}`,
            textAlign: "center",
            whiteSpace: "nowrap",
          }}
        >
          <Typography variant="h6" component="p" sx={{ fontWeight: 700, lineHeight: 1.2, color: colors.text.primary }}>
            {formatKilowatts(powerKW)}
          </Typography>
          <Typography variant="caption" component="p" sx={{ color: colors.text.secondary }}>
            {staleAt ? staleCaption(staleAt) : flowingCaption}
          </Typography>
        </Box>
      )}
    </Box>
  );
};

/** The solid conduit: thickness from the power, white chevrons from 7 px, and the arrowhead at "Tu punto". */
const FlowingConduit: FC<{ powerKW: number }> = ({ powerKW }) => {
  const thickness = conduitThickness(powerKW);
  const arrow = arrowheadSize(thickness);
  const lineEnd = conduitLineEnd(thickness);
  const halfWidth = chevronHalfWidth(thickness);
  return (
    <g data-testid="conduit" data-style="solid" data-thickness={thickness}>
      <line x1={CENTER_X} y1={CONDUIT_START} x2={CENTER_X} y2={lineEnd} stroke={ENERGY_COLORS.assigned} strokeWidth={thickness} />
      {chevronPositions(thickness).map((y) => (
        <polyline
          key={y}
          data-testid="chevron"
          points={`${CENTER_X - halfWidth},${y - halfWidth} ${CENTER_X},${y} ${CENTER_X + halfWidth},${y - halfWidth}`}
          fill="none"
          stroke={colors.background.paper}
          strokeWidth={1.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
      <Arrowhead {...arrow} color={ENERGY_COLORS.assigned} />
    </g>
  );
};

interface Tween {
  from: number;
  to: number;
  /** The animation clock, in ms, at which it started. */
  start: number;
}

const valueAt = (tween: Tween, clock: number) => interpolate(tween.from, tween.to, clock - tween.start);
const steady = (value: number, clock: number): Tween => ({ from: value, to: value, start: clock });

/** A dot's position along the pool, `offset` px past the conduit's start, wrapped by the pool's length. */
const wrap = (offset: number) => ((offset % POOL_LENGTH) + POOL_LENGTH) % POOL_LENGTH;

/**
 * The solid conduit with particles (UI-TDY-009, UI-TDY-010): white dots, one every 16 px, running
 * towards "Tu punto" at a speed that follows the power, with no chevrons. Thickness and speed ease
 * to each new data point's values. Once nothing flows (`draining`), no new dot enters: the dots in
 * flight keep their speed and fade while the conduit thins, and `onDrained` hands over to the dashed
 * conduit.
 *
 * One requestAnimationFrame loop writes the attributes through refs, so frames never re-render it.
 * It stops while the page is hidden and resumes where it was, without the time spent hidden.
 */
const AnimatedConduit: FC<{
  targetThickness: number;
  targetSpeed: number;
  draining: boolean;
  /** Start from the thinnest conduit and the slowest speed, as a flow coming from the dashed conduit. */
  fromThinnest: boolean;
  onDrained: () => void;
}> = ({ targetThickness, targetSpeed, draining, fromThinnest, onDrained }) => {
  // What React renders once; the loop alone changes it afterwards, so a render never undoes a frame.
  const [initial] = useState(() => ({
    thickness: fromThinnest ? MIN_THICKNESS : targetThickness,
    speed: fromThinnest ? particleSpeed(0) : targetSpeed,
  }));
  const engine = useRef({
    /** Milliseconds of animation run so far: frame time while visible, never the time spent hidden. */
    clock: 0,
    lastFrame: null as number | null,
    frame: null as number | null,
    thickness: steady(initial.thickness, 0),
    speed: steady(initial.speed, 0),
    /** How far the dots have run, in px. */
    travel: 0,
    /** Clock and travel when the drain began; null while power flows. */
    drain: null as { clock: number; travel: number } | null,
  });
  const lineRef = useRef<SVGLineElement>(null);
  const arrowRef = useRef<SVGPolygonElement>(null);
  const particlesRef = useRef<SVGGElement>(null);
  const onDrainedRef = useRef(onDrained);
  onDrainedRef.current = onDrained;
  // Starts the loop if it is not running; set by the loop's effect.
  const resumeRef = useRef<() => void>(() => {});

  const draw = useCallback(() => {
    const state = engine.current;
    const geometry = particleGeometry(state);
    lineRef.current?.setAttribute("stroke-width", String(geometry.thickness));
    lineRef.current?.setAttribute("y2", String(geometry.lineEnd));
    arrowRef.current?.setAttribute("points", geometry.arrowPoints);
    const group = particlesRef.current;
    if (!group) return;
    group.setAttribute("opacity", String(geometry.opacity));
    Array.from(group.children).forEach((dot, index) => {
      const particle = geometry.particles[index];
      dot.setAttribute("cy", String(particle.y));
      dot.setAttribute("r", String(geometry.radius));
      dot.setAttribute("visibility", particle.visible ? "visible" : "hidden");
    });
  }, []);

  // A new data point, or power stopping or coming back: ease from wherever the conduit is now.
  // A layout effect, so no frame can run between the render and the new targets.
  useLayoutEffect(() => {
    const state = engine.current;
    const now = state.clock;
    const thickness = valueAt(state.thickness, now);
    const speed = valueAt(state.speed, now);
    if (draining) {
      if (state.drain) return;
      state.drain = { clock: now, travel: state.travel };
      state.thickness = { from: thickness, to: MIN_THICKNESS, start: now };
      state.speed = steady(speed, now);
    } else {
      state.drain = null;
      state.thickness = { from: thickness, to: targetThickness, start: now };
      state.speed = { from: speed, to: targetSpeed, start: now };
      // Power came back as a drain ended: the loop may have stopped on that last frame.
      resumeRef.current();
    }
    draw();
  }, [targetThickness, targetSpeed, draining, draw]);

  useEffect(() => {
    const state = engine.current;
    const step = (timestamp: number) => {
      state.frame = null;
      if (state.lastFrame !== null) {
        const elapsed = Math.min(MAX_FRAME_MS, Math.max(0, timestamp - state.lastFrame));
        state.clock += elapsed;
        state.travel += (valueAt(state.speed, state.clock) * elapsed) / 1000;
      }
      state.lastFrame = timestamp;
      draw();
      if (state.drain && state.clock - state.drain.clock >= DRAIN_MS) {
        onDrainedRef.current();
        return;
      }
      state.frame = requestAnimationFrame(step);
    };
    const start = () => {
      if (state.frame !== null || document.visibilityState === "hidden") return;
      // The first frame only takes the time, so the hidden interval is never applied as a jump.
      state.lastFrame = null;
      state.frame = requestAnimationFrame(step);
    };
    const stop = () => {
      if (state.frame !== null) cancelAnimationFrame(state.frame);
      state.frame = null;
    };
    const onVisibilityChange = () => (document.visibilityState === "hidden" ? stop() : start());
    document.addEventListener("visibilitychange", onVisibilityChange);
    resumeRef.current = start;
    start();
    return () => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
      stop();
    };
  }, [draw]);

  const first = particleGeometry({ clock: 0, thickness: steady(initial.thickness, 0), travel: 0, drain: null });
  return (
    <g data-testid="conduit" data-style="solid" data-motion={draining ? "drain" : "run"}>
      <line
        ref={lineRef}
        x1={CENTER_X}
        y1={CONDUIT_START}
        x2={CENTER_X}
        y2={first.lineEnd}
        stroke={ENERGY_COLORS.assigned}
        strokeWidth={first.thickness}
      />
      <g ref={particlesRef} data-testid="particles" opacity={1}>
        {first.particles.map((particle, index) => (
          <circle
            key={index}
            data-testid="particle"
            cx={CENTER_X}
            cy={particle.y}
            r={first.radius}
            visibility={particle.visible ? "visible" : "hidden"}
            fill={colors.background.paper}
          />
        ))}
      </g>
      <polygon ref={arrowRef} points={first.arrowPoints} fill={ENERGY_COLORS.assigned} />
    </g>
  );
};

/**
 * Where everything on the animated conduit is at a moment of the animation. A dot is drawn only
 * while its centre is on the line, between the conduit's start and its arrowhead. While draining,
 * a dot is never wrapped back to the start, so no new dot enters.
 */
function particleGeometry(state: {
  clock: number;
  thickness: Tween;
  travel: number;
  drain: { clock: number; travel: number } | null;
}) {
  const thickness = valueAt(state.thickness, state.clock);
  const lineEnd = conduitLineEnd(thickness);
  const arrow = arrowheadSize(thickness);
  const { drain } = state;
  const particles = Array.from({ length: PARTICLE_COUNT }, (_, index) => {
    const offset = drain
      ? wrap(drain.travel + index * PARTICLE_SPACING) + (state.travel - drain.travel)
      : wrap(state.travel + index * PARTICLE_SPACING);
    const y = CONDUIT_START + offset;
    return { y, visible: y <= lineEnd };
  });
  return {
    thickness,
    lineEnd,
    arrowPoints: arrowheadPoints(arrow.length, arrow.halfWidth),
    radius: particleDiameter(thickness) / 2,
    opacity: drain ? Math.max(0, 1 - (state.clock - drain.clock) / DRAIN_MS) : 1,
    particles,
  };
}

/** No power flowing, or nothing to show yet: a thin dashed line in the inactive colour. */
const DashedConduit: FC = () => (
  <g data-testid="conduit" data-style="dashed">
    <line
      x1={CENTER_X}
      y1={CONDUIT_START}
      x2={CENTER_X}
      y2={CONDUIT_END - DASHED_ARROWHEAD.length}
      stroke={colors.border.inactive}
      strokeWidth={DASHED_WIDTH}
      strokeDasharray={DASH}
    />
    <Arrowhead {...DASHED_ARROWHEAD} color={colors.border.inactive} />
  </g>
);

const Arrowhead: FC<{ length: number; halfWidth: number; color: string }> = ({ length, halfWidth, color }) => (
  <polygon points={arrowheadPoints(length, halfWidth)} fill={color} />
);

const NodeIcon: FC<{ y: number; color: string; children: ReactNode }> = ({ y, color, children }) => (
  <Box
    sx={{
      position: "absolute",
      left: left(CENTER_X),
      top: top(y),
      transform: "translate(-50%, -50%)",
      display: "flex",
      color,
    }}
  >
    {children}
  </Box>
);

/** A node's caption and value, to its right; long names wrap rather than run off the hero. */
const NodeLabel: FC<{ y: number; caption: string; value: string | null }> = ({ y, caption, value }) => (
  <Box
    sx={{
      position: "absolute",
      left: left(CENTER_X + NODE_RADIUS + 12),
      right: 0,
      top: top(y),
      transform: "translateY(-50%)",
      minWidth: 0,
    }}
  >
    <Typography variant="caption" component="p" sx={{ color: colors.text.secondary, lineHeight: 1.3 }}>
      {caption}
    </Typography>
    {value !== null && (
      <Typography
        variant="body2"
        component="p"
        sx={{
          fontWeight: 600,
          color: colors.text.primary,
          lineHeight: 1.3,
          display: "-webkit-box",
          WebkitLineClamp: 2,
          WebkitBoxOrient: "vertical",
          overflow: "hidden",
          overflowWrap: "anywhere",
        }}
      >
        {value}
      </Typography>
    )}
  </Box>
);
