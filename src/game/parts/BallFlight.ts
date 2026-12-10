import type Phaser from "phaser";
import { sfx } from "../../audio/Sfx";
import { opponent, type Shot, type Side } from "../../domain/engine";
import type { Point } from "../../domain/geometry";
import { BALL_START, touchdown, type ThrowResult } from "../../domain/throw";
import { BALL_RADIUS, U, toPx } from "../layout";
import type { Palette } from "../palette";
import type { CupLayer } from "./CupLayer";
import type { Juice } from "./Juice";

const AIR_MS = 650;
const BOUNCE_MS = [430, 220] as const;
const SINK_SCALE = 0.4;
const SINK_ALPHA = 0.2;

export class BallFlight {
  private readonly resting: Record<
    Side,
    { body: Phaser.GameObjects.Arc; ring: Phaser.GameObjects.Arc }
  >;
  private readonly flying: Phaser.GameObjects.Arc;

  constructor(
    private readonly scene: Phaser.Scene,
    palette: Palette,
    private readonly cups: CupLayer,
    private readonly juice: Juice,
  ) {
    const rest = (side: Side) => {
      const at = toPx(BALL_START[side]);
      return {
        ring: scene.add
          .circle(at.x, at.y, (BALL_RADIUS + 0.7) * U)
          .setStrokeStyle(0.5 * U, palette.accent),
        body: scene.add.circle(at.x, at.y, BALL_RADIUS * U, palette.strong),
      };
    };
    this.resting = { 0: rest(0), 1: rest(1) };
    this.flying = scene.add
      .circle(0, 0, BALL_RADIUS * U, palette.strong)
      .setVisible(false)
      .setDepth(10);
  }

  highlight(side: Side | null): void {
    for (const s of [0, 1] as const) this.resting[s].ring.setVisible(s === side);
  }

  /** Animate a throw. A finale (the match-winning throw) plays in slow motion and lands harder. */
  async play(side: Side, result: ThrowResult, shot: Shot, finale = false): Promise<void> {
    if (finale) await this.juice.slowMotion(() => this.fly(side, result, shot, true));
    else await this.fly(side, result, shot, false);
  }

  private async fly(side: Side, result: ThrowResult, shot: Shot, finale: boolean): Promise<void> {
    const origin = BALL_START[side];
    const defender = opponent(side);
    const { landing } = result;
    this.resting[side].ring.setVisible(false);
    const ball = this.flying.setVisible(true).setAlpha(1).setScale(1);
    sfx.throw();

    if (shot === "air") {
      await this.hop(ball, origin, landing, AIR_MS, 1.5);
    } else {
      const mid = touchdown(origin, landing);
      await this.hop(ball, origin, mid, BOUNCE_MS[0], 1.4);
      sfx.tap();
      await this.hop(ball, mid, landing, BOUNCE_MS[1], 1.25);
    }

    const cupAt = result.touched !== null ? this.cups.positionOf(defender, result.touched) : null;
    switch (result.contact) {
      case "clean":
        if (cupAt) {
          await this.sink(ball, cupAt, 220);
          this.landIn(cupAt, finale);
        } else await this.fade(ball);
        break;
      case "rattle-in":
        if (cupAt) {
          this.hitRim(defender, result.touched!, 1.1);
          await this.rattle(ball, cupAt, toPx(landing));
          this.landIn(cupAt, finale);
        } else await this.fade(ball);
        break;
      case "bounce-out":
        this.hitRim(defender, result.touched!, 1.12);
        await this.bounceAway(ball, landing, result.bounces);
        break;
      case "ricochet": {
        this.hitRim(defender, result.touched!, 1.12);
        const next = result.target !== null ? this.cups.positionOf(defender, result.target) : null;
        if (result.deflect) await this.hop(ball, landing, result.deflect, 300, 1.5, "Quad.easeOut");
        if (next) {
          await this.sink(ball, next, 200);
          this.landIn(next, finale);
        } else await this.fade(ball);
        break;
      }
      default:
        sfx.tap();
        await this.bounceAway(ball, landing, result.bounces);
    }
    ball.setVisible(false).setAlpha(1).setScale(1);
  }

  private hitRim(side: Side, cup: number, peak: number): void {
    this.cups.wobble(side, cup, peak);
    sfx.rim();
    this.juice.shake("light");
  }

  private landIn(cup: Point, finale: boolean): void {
    sfx.plop(finale);
    this.juice.splash(cup, finale);
    this.juice.shake(finale ? "big" : "hit");
  }

  private hop(
    ball: Phaser.GameObjects.Arc,
    from: Point,
    to: Point,
    duration: number,
    peak: number,
    ease = "Linear",
  ): Promise<void> {
    const a = toPx(from);
    const b = toPx(to);
    ball.setPosition(a.x, a.y);
    this.scene.tweens.add({
      targets: ball,
      scale: peak,
      duration: duration / 2,
      yoyo: true,
      ease: "Sine.easeOut",
    });
    return this.tween({
      targets: ball,
      x: b.x,
      y: b.y,
      duration,
      ease,
      onUpdate: () => this.juice.trail(ball),
    });
  }

  private async bounceAway(
    ball: Phaser.GameObjects.Arc,
    from: Point,
    bounces: Point[],
  ): Promise<void> {
    let at = from;
    for (const [i, next] of bounces.entries()) {
      const cm = Math.hypot(next.x - at.x, next.y - at.y);
      const duration = Math.min(420, Math.max(180, cm * 16));
      const last = i === bounces.length - 1;
      await this.hop(ball, at, next, duration, 1.7 - i * 0.25, last ? "Quad.easeOut" : "Linear");
      sfx.tap(Math.max(0.3, 0.8 - i * 0.25));
      at = next;
    }
    await this.fade(ball);
  }

  private sink(ball: Phaser.GameObjects.Arc, at: Point, duration: number): Promise<void> {
    return this.tween({
      targets: ball,
      x: at.x,
      y: at.y,
      scale: SINK_SCALE,
      alpha: SINK_ALPHA,
      duration,
      ease: "Quad.easeIn",
    });
  }

  private fade(ball: Phaser.GameObjects.Arc): Promise<void> {
    return this.tween({ targets: ball, alpha: 0, duration: 200 });
  }

  private async rattle(ball: Phaser.GameObjects.Arc, center: Point, from: Point): Promise<void> {
    const start = Math.atan2(from.y - center.y, from.x - center.x);
    const r0 = Math.max(Math.hypot(from.x - center.x, from.y - center.y), 2 * U);
    const progress = { t: 0 };
    await this.tween({
      targets: progress,
      t: 1,
      duration: 750,
      ease: "Sine.easeOut",
      onUpdate: () => {
        const angle = start + progress.t * Math.PI * 3.5;
        const radius = r0 * (1 - progress.t * 0.85);
        ball.setPosition(center.x + Math.cos(angle) * radius, center.y + Math.sin(angle) * radius);
      },
    });
    await this.sink(ball, center, 160);
  }

  private tween(config: Phaser.Types.Tweens.TweenBuilderConfig): Promise<void> {
    return new Promise((resolve) => {
      this.scene.tweens.add({ ...config, onComplete: () => resolve() });
    });
  }
}
