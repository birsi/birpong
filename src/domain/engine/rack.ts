import { distance, type Point } from "../geometry";
import { RERACK_COUNTS, TABLE_W } from "./constants";
import type { Cup, Side } from "./types";

const LEFT_SLOTS: readonly Point[] = [
  { x: 31.9, y: 30.0 },
  { x: 23.93, y: 25.4 },
  { x: 23.93, y: 34.6 },
  { x: 15.97, y: 20.8 },
  { x: 15.97, y: 30.0 },
  { x: 15.97, y: 39.2 },
  { x: 8.0, y: 16.2 },
  { x: 8.0, y: 25.4 },
  { x: 8.0, y: 34.6 },
  { x: 8.0, y: 43.8 },
];

export function slotPosition(side: Side, slot: number): Point {
  const p = LEFT_SLOTS[slot];
  if (!p) throw new RangeError(`bad slot ${slot}`);
  return { x: side === 0 ? p.x : TABLE_W - p.x, y: p.y };
}

export function makeRack(count: number): Cup[] {
  return Array.from({ length: count }, (_, i) => ({ id: i, slot: i }));
}

export function reRack(cups: Cup[]): Cup[] {
  if (!RERACK_COUNTS.includes(cups.length)) return cups;
  const ordered = [...cups].sort((a, b) => a.slot - b.slot);
  return ordered.map((c, i) => ({ id: c.id, slot: i }));
}

export function cupDistance(side: Side, a: Cup, b: Cup): number {
  return distance(slotPosition(side, a.slot), slotPosition(side, b.slot));
}

export function rackOutline(side: Side): [Point, Point, Point] {
  const mirror = (p: Point): Point => ({ x: side === 0 ? p.x : TABLE_W - p.x, y: p.y });
  return [mirror({ x: 2.2, y: 6.15 }), mirror({ x: 2.2, y: 53.85 }), mirror({ x: 43.5, y: 30 })];
}
