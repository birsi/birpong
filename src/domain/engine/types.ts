export type Side = 0 | 1;
export type Shot = "air" | "bounce";
export type Rps = "rock" | "paper" | "scissors";

export interface Cup {
  id: number;
  slot: number;
}

export type Phase = "rps" | "throwing" | "reroll" | "over";

export interface ThrowRecord {
  turn: number;
  side: Side;
  shot: Shot;
  slot: number | null;
  hit: boolean;
  marked: number;
}

export interface State {
  phase: Phase;
  cups: [Cup[], Cup[]];
  first: Side | null;
  thrower: Side;
  turn: number;
  ballsThrown: number;
  hitsInRound: number;
  ballsBackUsed: boolean;
  pending: number[];
  suddenDeath: boolean;
  winner: Side | null;
  log: ThrowRecord[];
}

export type Action =
  | { type: "rps"; choices: [Rps, Rps] }
  | { type: "throw"; shot: Shot; target: number | null; second?: number };
