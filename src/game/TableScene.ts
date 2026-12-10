import Phaser from "phaser";
import type { Shot, Side, State } from "../domain/engine";
import type { Aim, ThrowResult } from "../domain/throw";
import { readPalette } from "./palette";
import { AimOverlay } from "./parts/AimOverlay";
import { Backdrop } from "./parts/Backdrop";
import { BallFlight } from "./parts/BallFlight";
import { CupLayer } from "./parts/CupLayer";
import { DragInput } from "./parts/DragInput";
import { Juice } from "./parts/Juice";

export interface SceneView {
  state: State;
  shot: Shot;
  canThrow: boolean;
  names: [string, string];
}

export interface SceneCallbacks {
  onAim(aim: Aim | null): void;
  onThrow(aim: Aim): void;
}

export class TableScene extends Phaser.Scene {
  private view: SceneView | null = null;
  private backdrop!: Backdrop;
  private cups!: CupLayer;
  private aim!: AimOverlay;
  private balls!: BallFlight;
  private drag!: DragInput;
  private markCreated!: () => void;
  // Phaser creates the scene on an animation frame, which a hidden tab may not get for a while.
  private readonly created = new Promise<void>((resolve) => (this.markCreated = resolve));

  constructor(private readonly callbacks: SceneCallbacks) {
    super("table");
  }

  create(): void {
    const palette = readPalette();
    this.backdrop = new Backdrop(this, palette);
    this.cups = new CupLayer(this, palette);
    this.aim = new AimOverlay(this, palette);
    this.balls = new BallFlight(this, palette, this.cups, new Juice(this, palette));
    this.drag = new DragInput(this, {
      grabbableSide: () => (this.view?.canThrow ? this.view.state.thrower : null),
      onAim: (aim) => {
        if (this.view) this.aim.draw(aim, this.view.shot, this.view.state);
        this.callbacks.onAim(aim);
      },
      onThrow: (aim) => this.callbacks.onThrow(aim),
    });
    if (this.view) this.setView(this.view);
    this.markCreated();
  }

  setView(view: SceneView): void {
    this.view = view;
    if (!this.cups) return;
    if (!view.canThrow) this.drag.cancel();
    this.backdrop.setNames(view.names);
    this.cups.sync(view.state);
    this.balls.highlight(view.canThrow ? view.state.thrower : null);
    this.aim.draw(this.drag.current, view.shot, view.state);
  }

  previewAim(aim: Aim | null, shot: Shot): void {
    if (this.view) this.aim.draw(aim, shot, this.view.state);
  }

  async chooseSecondCup(defender: Side, target: number, candidates: number[]): Promise<number> {
    await this.created;
    return this.cups.choose(defender, target, candidates);
  }

  async playFlight(side: Side, result: ThrowResult, shot: Shot, finale = false): Promise<void> {
    await this.created;
    return this.balls.play(side, result, shot, finale);
  }
}
