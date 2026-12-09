import type { Point } from "../geometry";

export interface Aim {
  dir: Point;
  power: number;
  handle: Point;
}

export type Contact = "none" | "clean" | "rattle-in" | "bounce-out" | "ricochet";

export interface ThrowResult {
  landing: Point;
  target: number | null;
  contact: Contact;
  touched: number | null;
  deflect: Point | null;
  bounces: Point[];
}
