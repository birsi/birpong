import { CUPS_PER_SIDE, type Side, type State } from "../domain/engine";
import { BALLS_PER_ROUND } from "../domain/engine";
import { hint, turnTitle, type Names } from "./narration";
import type { Shot } from "../domain/engine";

export type DotKind = "standing" | "hit" | "gone";

export interface ScoreView {
  side: Side;
  name: string;
  tag: string;
  mine: boolean;
  standing: number;
  dots: DotKind[];
}

export function scoreView(
  state: State,
  side: Side,
  name: string,
  tag: string,
  mine: boolean,
): ScoreView {
  const standing = state.cups[side].length;
  const hits = side === state.thrower ? 0 : state.pending.length;
  const dots: DotKind[] = Array.from({ length: CUPS_PER_SIDE }, (_, i) =>
    i < standing - hits ? "standing" : i < standing ? "hit" : "gone",
  );
  return { side, name, tag, mine, standing, dots };
}

export type BallKind = "hit" | "miss" | "now" | "waiting";

export interface BallView {
  kind: BallKind;
  /** What the card shows: always "Ball 1" or "Ball 2", so the layout never shifts. */
  name: string;
  /** The full state, for screen readers: "Ball 1 hit". */
  label: string;
}

export interface TurnView {
  title: string;
  balls: BallView[] | null;
  text: string;
  over: boolean;
}

export function turnView(
  state: State,
  shot: Shot,
  note: string,
  names: Names,
  humanTurn: boolean,
): TurnView {
  const over = state.phase === "over";
  const thrown = state.log.slice(state.log.length - state.ballsThrown);
  const balls = over
    ? null
    : Array.from({ length: BALLS_PER_ROUND }, (_, i): BallView => {
        const name = `Ball ${i + 1}`;
        const done = thrown[i];
        if (done) {
          const result = done.hit ? "hit" : "miss";
          return { kind: result, name, label: `${name} ${result}` };
        }
        if (i === state.ballsThrown) return { kind: "now", name, label: `${name} aiming` };
        return { kind: "waiting", name, label: name };
      });
  const waiting = `${names[state.thrower]} is aiming…`;
  const text = note || (humanTurn || over ? hint(state, shot) : waiting);
  return { title: turnTitle(state, names), balls, text, over };
}

export type LogOutcome = "hit" | "pending" | "miss";

export interface LogBall {
  n: number;
  shot: string;
  outcome: LogOutcome;
  result: string;
}

export interface LogTurn {
  turn: number;
  who: string;
  tag: string;
  mine: boolean;
  balls: LogBall[];
}

/** The last few turns, newest first, each with its balls in the order they were thrown. */
export function logTurns(
  state: State,
  names: Names,
  localSide: Side,
  opponentTag: string,
  turns = 3,
): LogTurn[] {
  const groups: LogTurn[] = [];
  for (const r of state.log) {
    let group = groups.at(-1);
    if (!group || group.turn !== r.turn) {
      const mine = r.side === localSide;
      group = {
        turn: r.turn,
        who: names[r.side],
        tag: mine ? "YOU" : opponentTag,
        mine,
        balls: [],
      };
      groups.push(group);
    }
    const waiting = r.hit && state.pending.length > 0 && r.turn === state.turn;
    const cups = r.marked === 2 ? " · 2 cups" : "";
    const later = r.marked === 2 ? " · cups go at turn end" : " · cup goes at turn end";
    group.balls.push({
      n: group.balls.length + 1,
      shot: r.shot === "air" ? "Air" : "Bounce",
      outcome: !r.hit ? "miss" : waiting ? "pending" : "hit",
      result: !r.hit ? "Miss" : waiting ? `Hit${later}` : `Hit${cups}`,
    });
  }
  return groups.slice(-turns).reverse();
}
