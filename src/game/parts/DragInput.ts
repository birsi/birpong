import type Phaser from "phaser";
import type { Side } from "../../domain/engine";
import type { Point } from "../../domain/geometry";
import { BALL_START, MAX_PULL, MIN_POWER, aimFromPull, type Aim } from "../../domain/throw";
import { SCENE_W, toCm } from "../layout";

const GRAB_RADIUS = 16;
/** On touch screens, how far (CSS pixels) the finger travels for full power. */
const TOUCH_FULL_PULL_PX = 110;
/** The table's middle, in cm: on touch, a drag can start anywhere on the thrower's half. */
const TABLE_MIDDLE = 120;

export interface DragHandlers {
  grabbableSide(): Side | null;
  onAim(aim: Aim | null): void;
  onThrow(aim: Aim): void;
}

export class DragInput {
  private side: Side | null = null;
  private aim: Aim | null = null;
  /**
   * Touch only: where the finger landed, and how much to scale its travel. The pull is measured
   * from there rather than from the ball, which sits right at the screen edge on a phone.
   */
  private touch: { anchor: Point; scale: number } | null = null;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly handlers: DragHandlers,
  ) {
    scene.input.on("pointerdown", (p: Phaser.Input.Pointer) => this.start(p));
    scene.input.on("pointermove", (p: Phaser.Input.Pointer) => this.move(p));
    scene.input.on("pointerup", () => this.release());
    scene.input.on("pointerupoutside", () => this.release());
  }

  get current(): Aim | null {
    return this.aim;
  }

  cancel(): void {
    if (!this.aim) return;
    this.side = null;
    this.aim = null;
    this.touch = null;
    this.handlers.onAim(null);
  }

  private start(pointer: Phaser.Input.Pointer): void {
    const side = this.handlers.grabbableSide();
    if (side === null) return;
    const at = this.cm(pointer);
    const ball = BALL_START[side];
    if (pointer.wasTouch) {
      if (ball.x < TABLE_MIDDLE !== at.x < TABLE_MIDDLE) return;
      const cssPerCm = this.scene.scale.displaySize.width / SCENE_W;
      this.touch = { anchor: at, scale: (cssPerCm * MAX_PULL) / TOUCH_FULL_PULL_PX };
      this.side = side;
      this.update(this.idleAim(side));
      return;
    }
    if (Math.hypot(at.x - ball.x, at.y - ball.y) > GRAB_RADIUS) return;
    this.touch = null;
    this.side = side;
    this.update(aimFromPull(ball, at) ?? this.idleAim(side));
  }

  private move(pointer: Phaser.Input.Pointer): void {
    if (this.side === null || !this.aim) return;
    const ball = BALL_START[this.side];
    this.update(
      aimFromPull(ball, this.pull(ball, pointer)) ?? { ...this.aim, power: 0, handle: ball },
    );
  }

  private release(): void {
    const aim = this.aim;
    if (!aim) return;
    this.side = null;
    this.aim = null;
    this.touch = null;
    this.handlers.onAim(null);
    if (aim.power >= MIN_POWER) this.handlers.onThrow(aim);
  }

  private update(aim: Aim): void {
    this.aim = aim;
    this.handlers.onAim(aim);
  }

  private idleAim(side: Side): Aim {
    const ball = BALL_START[side];
    return { dir: { x: ball.x < 120 ? 1 : -1, y: 0 }, power: 0, handle: ball };
  }

  /** The point the ball is pulled to: the pointer itself, or on touch the finger's scaled travel. */
  private pull(ball: Point, pointer: Phaser.Input.Pointer): Point {
    const at = this.cm(pointer);
    if (!this.touch) return at;
    const { anchor, scale } = this.touch;
    return { x: ball.x + (at.x - anchor.x) * scale, y: ball.y + (at.y - anchor.y) * scale };
  }

  private cm(pointer: Phaser.Input.Pointer): Point {
    return toCm(pointer.worldX, pointer.worldY);
  }
}
