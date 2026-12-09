import { chooseThrow, type CpuLevel } from "../domain/cpu";
import { opponent, type Shot, type Side, type State } from "../domain/engine";
import {
  BALL_START,
  createRng,
  resolveThrow,
  type Aim,
  type Rng,
  type ThrowResult,
} from "../domain/throw";
import type { MatchRecord } from "../domain/stats";
import { OnlineSession } from "../online/OnlineSession";
import { levelLabel } from "./narration";

export interface ResolvedThrow {
  side: Side;
  shot: Shot;
  result: ThrowResult;
  preview: Aim | null;
}

export interface MatchDriver {
  readonly localSide: Side;
  readonly nickname: string;
  readonly opponentCardName: string;
  readonly opponentName: string;
  readonly opponentTag: string;
  readonly modeLabel: string;
  readonly mode: MatchRecord["mode"];
  readonly recordOpponent: string;

  localThrow(state: State, shot: Shot, aim: Aim): Promise<ResolvedThrow>;
  opponentThrow(state: State): Promise<ResolvedThrow>;
  sendPick(cup: number): void;
  opponentPick(): Promise<number | undefined>;
  destroy(): void;
}

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

const CPU_THINK_MS = 600;

export class SoloDriver implements MatchDriver {
  readonly localSide: Side = 0;
  readonly opponentName = "CPU";
  readonly opponentTag = "CPU";
  readonly mode = "solo" as const;
  readonly opponentCardName: string;
  readonly modeLabel: string;
  readonly recordOpponent: string;
  private readonly rng: Rng;
  private disposed = false;

  constructor(
    readonly nickname: string,
    private readonly level: CpuLevel,
    seed: number,
  ) {
    this.rng = createRng(seed);
    this.opponentCardName = levelLabel(level);
    this.modeLabel = `Solo · CPU ${level}`;
    this.recordOpponent = `CPU ${level}`;
  }

  async localThrow(state: State, shot: Shot, aim: Aim): Promise<ResolvedThrow> {
    return {
      side: this.localSide,
      shot,
      result: this.resolve(state, this.localSide, shot, aim),
      preview: null,
    };
  }

  async opponentThrow(state: State): Promise<ResolvedThrow> {
    const side = opponent(this.localSide);
    await sleep(CPU_THINK_MS);
    const choice = chooseThrow(state, side, this.level, this.rng);
    const result = this.resolve(state, side, choice.shot, choice.aim);
    return { side, shot: choice.shot, result, preview: this.disposed ? null : choice.aim };
  }

  sendPick(): void {}

  async opponentPick(): Promise<undefined> {
    return undefined;
  }

  destroy(): void {
    this.disposed = true;
  }

  private resolve(state: State, side: Side, shot: Shot, aim: Aim): ThrowResult {
    const defender = opponent(side);
    return resolveThrow(BALL_START[side], aim, shot, defender, state.cups[defender], this.rng);
  }
}

export class OnlineDriver implements MatchDriver {
  readonly opponentTag = "OPP";
  readonly modeLabel = "Online · 1 v 1";
  readonly mode = "online" as const;
  private readonly rng = createRng(Date.now());

  constructor(
    private readonly session: OnlineSession,
    readonly nickname: string,
  ) {}

  get localSide(): Side {
    return this.session.localSide;
  }

  get opponentName(): string {
    return this.session.opponentName ?? "Opponent";
  }

  get opponentCardName(): string {
    return this.opponentName;
  }

  get recordOpponent(): string {
    return this.opponentName;
  }

  async localThrow(state: State, shot: Shot, aim: Aim): Promise<ResolvedThrow> {
    if (this.session.role === "host") return this.hostResolve(state, this.localSide, shot, aim);
    this.session.sendThrow(shot, aim);
    return this.fromOutcome(await this.session.nextOutcome());
  }

  async opponentThrow(state: State): Promise<ResolvedThrow> {
    if (this.session.role === "host") {
      const request = await this.session.nextThrowRequest();
      return this.hostResolve(state, opponent(this.localSide), request.shot, request.aim);
    }
    return this.fromOutcome(await this.session.nextOutcome());
  }

  sendPick(cup: number): void {
    this.session.sendPick(cup);
  }

  opponentPick(): Promise<number> {
    return this.session.nextPick();
  }

  destroy(): void {
    // The session outlives the match (rematch); screens that own it leave it.
  }

  private hostResolve(state: State, side: Side, shot: Shot, aim: Aim): ResolvedThrow {
    const defender = opponent(side);
    const result = resolveThrow(
      BALL_START[side],
      aim,
      shot,
      defender,
      state.cups[defender],
      this.rng,
    );
    this.session.sendOutcome({ side, shot, result });
    return { side, shot, result, preview: null };
  }

  private fromOutcome(outcome: { side: Side; shot: Shot; result: ThrowResult }): ResolvedThrow {
    return { ...outcome, preview: null };
  }
}
