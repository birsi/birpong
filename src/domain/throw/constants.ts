import type { Point } from "../geometry";
import type { Shot, Side } from "../engine";

// All distances are cm on the 240 x 60 table. Every number here is a placeholder to tune.

export const BALL_START: Record<Side, Point> = {
  0: { x: -13, y: 30 },
  1: { x: 253, y: 30 },
};

export const MAX_RANGE = 330;
export const MAX_PULL = 18;
export const MIN_POWER = 0.05;

export const RING_RADIUS: Record<Shot, number> = { air: 6, bounce: 12.5 };
export const BOUNCE_WINDOW: readonly [number, number] = [0.64, 0.78];
export const BOUNCE_TOUCHDOWN = 0.667;

export const CUP_RADIUS = 4.3;
export const CUP_CORE = 2.6;
export const RIM_IN_INNER = 0.75;
export const RIM_IN_OUTER = 0.2;
export const DEFLECT_MIN = 6;
export const DEFLECT_MAX = 14;
export const KICK_JITTER = 0.8;

export const RICOCHET_CHANCE = 0.12;
export const RICOCHET_REACH = 13;
export const RICOCHET_ARC = 0.7;

export const EXIT_SPREAD = 1.6;
export const EXIT_EXTRA_MIN = 5;
export const EXIT_EXTRA_MAX = 13;
export const TABLE_MARGIN = 3;
