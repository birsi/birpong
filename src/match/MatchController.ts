import {
  opponent,
  reduce,
  secondCupCandidates,
  type Shot,
  type Side,
  type State,
} from "../domain/engine";
import { sfx } from "../audio/Sfx";
import type { Aim } from "../domain/throw";
import { createGame } from "../game/createGame";
import { TableScene } from "../game/TableScene";
import { OpponentLeft } from "../online/OnlineSession";
import { MatchPage } from "../ui/components/MatchPage";
import { ScoreCard } from "../ui/components/ScoreCard";
import { ShotPanel } from "../ui/components/ShotPanel";
import { ThrowLog } from "../ui/components/ThrowLog";
import { TurnCard } from "../ui/components/TurnCard";
import type { MatchDriver, ResolvedThrow } from "./drivers";
import { rimNote, turnSummary, YOU, type Names } from "./narration";
import { newMatch } from "./newMatch";
import { logTurns, scoreView, turnView } from "./viewModels";

const OPPONENT_AIM_MS = 700;
const FINISH_MS = 1600;
const JINGLE_DELAY_MS = 250;

export interface MatchCallbacks {
  onFinished(state: State): void;
  onLeave(): void;
  onOpponentLeft(): void;
  onOutOfSync(): void;
}

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export class MatchController {
  private readonly narrationNames: Names;
  private state: State;
  private shot: Shot = "air";
  private power = 0;
  private busy = false;
  private finished = false;
  private disposed = false;
  private note = "";

  private readonly scores: [ScoreCard, ScoreCard];
  private readonly turn = new TurnCard();
  private readonly shotPanel = new ShotPanel((shot) => this.selectShot(shot));
  private readonly log = new ThrowLog();
  private readonly scene: TableScene;
  private readonly game: Phaser.Game;

  constructor(
    root: HTMLElement,
    first: Side,
    private readonly driver: MatchDriver,
    private readonly callbacks: MatchCallbacks,
  ) {
    this.state = newMatch(first);
    const local = driver.localSide;
    this.narrationNames = local === 0 ? [YOU, driver.opponentName] : [driver.opponentName, YOU];
    this.scores = [
      new ScoreCard(`${this.cardName(0)} cups`),
      new ScoreCard(`${this.cardName(1)} cups`),
    ];

    const page = new MatchPage(
      root,
      {
        scoreA: this.scores[0],
        turn: this.turn,
        scoreB: this.scores[1],
        shotPanel: this.shotPanel,
        log: this.log,
      },
      { mode: driver.modeLabel, onLeave: () => callbacks.onLeave() },
    );
    this.scene = new TableScene({
      onAim: (aim) => this.onAim(aim),
      onThrow: (aim) => void this.localThrow(aim),
    });
    this.game = createGame(page.arena, this.scene);
    this.render();
    void this.next();
  }

  destroy(): void {
    this.disposed = true;
    this.driver.destroy();
    this.game.destroy(true);
  }

  private get localTurn(): boolean {
    return this.state.phase !== "over" && this.state.thrower === this.driver.localSide;
  }

  private cardName(side: Side): string {
    return side === this.driver.localSide ? this.driver.nickname : this.driver.opponentCardName;
  }

  private selectShot(shot: Shot): void {
    this.shot = shot;
    this.render();
  }

  private onAim(aim: Aim | null): void {
    this.power = aim?.power ?? 0;
    this.shotPanel.update({ shot: this.shot, power: this.power, enabled: this.localTurn });
  }

  private async next(): Promise<void> {
    if (this.disposed) return;
    if (this.state.phase === "over") {
      if (!this.finished) {
        this.finished = true;
        await sleep(FINISH_MS);
        if (!this.disposed) this.callbacks.onFinished(this.state);
      }
      return;
    }
    if (!this.localTurn) await this.opponentTurn();
  }

  private async localThrow(aim: Aim): Promise<void> {
    const shot = this.shot;
    this.note = "";
    this.busy = true;
    this.render();
    await this.resolveAndPlay(() => this.driver.localThrow(this.state, shot, aim));
  }

  private async opponentTurn(): Promise<void> {
    this.busy = true;
    this.render();
    await this.resolveAndPlay(() => this.driver.opponentThrow(this.state));
  }

  private async resolveAndPlay(resolve: () => Promise<ResolvedThrow>): Promise<void> {
    let thrown: ResolvedThrow;
    try {
      thrown = await resolve();
    } catch (error) {
      if (error instanceof OpponentLeft && !this.disposed) this.callbacks.onOpponentLeft();
      else if (!(error instanceof OpponentLeft)) throw error;
      return;
    }
    if (this.disposed) return;
    if (!this.playable(thrown)) return this.outOfSync();

    if (thrown.preview) {
      this.scene.previewAim(thrown.preview, thrown.shot);
      await sleep(OPPONENT_AIM_MS);
      this.scene.previewAim(null, thrown.shot);
      if (this.disposed) return;
    }
    this.note = "";
    this.render();
    await this.scene.playFlight(thrown.side, thrown.result, thrown.shot, this.endsMatch(thrown));
    if (this.disposed) return;

    let second: number | undefined;
    try {
      second = await this.pickSecondCup(thrown);
    } catch (error) {
      if (error instanceof OpponentLeft && !this.disposed) this.callbacks.onOpponentLeft();
      else if (!(error instanceof OpponentLeft)) throw error;
      return;
    }
    if (this.disposed) return;
    this.busy = false;

    const before = this.state;
    try {
      this.state = reduce(before, {
        type: "throw",
        shot: thrown.shot,
        target: thrown.result.target,
        second,
      });
    } catch {
      return this.outOfSync();
    }
    this.note = [
      rimNote(thrown.result.contact),
      turnSummary(before, this.state, this.narrationNames),
    ]
      .filter(Boolean)
      .join(" ");
    this.cue(before, this.state);
    this.render();
    await this.next();
  }

  /** Whether this throw wins the match, so the scene can play it as a finale. Bounce hits assume the nearest second cup. */
  private endsMatch({ shot, result }: ResolvedThrow): boolean {
    if (result.target === null) return false;
    try {
      return reduce(this.state, { type: "throw", shot, target: result.target }).phase === "over";
    } catch {
      return false;
    }
  }

  private cue(before: State, after: State): void {
    if (after.phase === "over" && before.phase !== "over") {
      const won = after.winner === this.driver.localSide;
      setTimeout(() => (won ? sfx.win() : sfx.lose()), JINGLE_DELAY_MS);
    } else if (
      after.thrower === before.thrower &&
      after.ballsThrown === 0 &&
      after.ballsBackUsed &&
      before.ballsThrown > 0
    ) {
      sfx.ballsBack();
    }
  }

  // Online throws come from the other browser, so they may not fit this state.
  private playable({ side, result }: ResolvedThrow): boolean {
    if (side !== this.state.thrower) return false;
    return (
      result.target === null || this.state.cups[opponent(side)].some((c) => c.id === result.target)
    );
  }

  private outOfSync(): void {
    if (!this.disposed) this.callbacks.onOutOfSync();
  }

  private async pickSecondCup(thrown: ResolvedThrow): Promise<number | undefined> {
    const { side, shot, result } = thrown;
    if (shot !== "bounce" || result.target === null) return undefined;
    const candidates = secondCupCandidates(this.state, result.target).map((c) => c.id);
    if (candidates.length < 2) return undefined;

    if (side === this.driver.localSide) {
      this.note = "Bounce hit! Click the second cup.";
      this.render();
      const cup = await this.scene.chooseSecondCup(opponent(side), result.target, candidates);
      this.driver.sendPick(cup);
      return cup;
    }
    if (this.driver.mode === "online") {
      this.note = `${this.driver.opponentName} is choosing the second cup.`;
      this.render();
    }
    const cup = await this.driver.opponentPick();
    return cup !== undefined && candidates.includes(cup) ? cup : undefined;
  }

  private render(): void {
    const { state, shot, driver } = this;
    const local = driver.localSide;
    for (const side of [0, 1] as const) {
      const mine = side === local;
      this.scores[side].update(
        scoreView(state, side, this.cardName(side), mine ? "YOU" : driver.opponentTag, mine),
      );
    }
    this.turn.update(turnView(state, shot, this.note, this.narrationNames, this.localTurn));
    this.log.update(logTurns(state, this.narrationNames, local, driver.opponentTag));
    this.shotPanel.update({ shot, power: this.power, enabled: this.localTurn && !this.busy });
    this.scene.setView({
      state,
      shot,
      canThrow: this.localTurn && !this.busy,
      names: [...this.narrationNames],
    });
  }
}
