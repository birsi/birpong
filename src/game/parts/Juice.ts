import type Phaser from "phaser";
import type { Point } from "../../domain/geometry";
import { CUP_RADIUS } from "../../domain/throw";
import { BALL_RADIUS, U } from "../layout";
import type { Palette } from "../palette";

const TRAIL_EVERY_MS = 28;

/** Screen shake, splashes and trails. Players who ask for reduced motion get only the calm parts. */
export class Juice {
  private readonly calm =
    globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
  private lastTrail = 0;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly palette: Palette,
  ) {}

  shake(strength: "light" | "hit" | "big"): void {
    if (this.calm) return;
    const [ms, intensity] = { light: [70, 0.0015], hit: [130, 0.004], big: [320, 0.009] }[strength];
    this.scene.cameras.main.shake(ms, intensity);
  }

  /** A ring and droplets bursting out of a cup. */
  splash(at: Point, big = false): void {
    const ring = this.scene.add
      .circle(at.x, at.y, CUP_RADIUS * U)
      .setStrokeStyle(0.6 * U, this.palette.accent)
      .setDepth(11);
    this.scene.tweens.add({
      targets: ring,
      scale: big ? 2.6 : 1.8,
      alpha: 0,
      duration: big ? 600 : 380,
      ease: "Quad.easeOut",
      onComplete: () => ring.destroy(),
    });
    if (this.calm) return;

    const drops = big ? 16 : 8;
    for (let i = 0; i < drops; i++) {
      const angle = (i / drops) * Math.PI * 2 + Math.random() * 0.5;
      const reach = (CUP_RADIUS + 3 + Math.random() * (big ? 12 : 6)) * U;
      const drop = this.scene.add
        .circle(at.x, at.y, (0.5 + Math.random() * 0.6) * U, this.palette.accent)
        .setDepth(11);
      this.scene.tweens.add({
        targets: drop,
        x: at.x + Math.cos(angle) * reach,
        y: at.y + Math.sin(angle) * reach,
        alpha: 0,
        scale: 0.3,
        duration: 320 + Math.random() * (big ? 400 : 180),
        ease: "Quad.easeOut",
        onComplete: () => drop.destroy(),
      });
    }
  }

  /** A fading ghost behind a flying ball. Call on every frame of its flight. */
  trail(ball: Phaser.GameObjects.Arc): void {
    if (this.calm) return;
    const now = this.scene.time.now;
    if (now - this.lastTrail < TRAIL_EVERY_MS) return;
    this.lastTrail = now;
    const ghost = this.scene.add
      .circle(ball.x, ball.y, BALL_RADIUS * U * ball.scale, this.palette.strong)
      .setAlpha(0.3 * ball.alpha)
      .setDepth(9);
    this.scene.tweens.add({
      targets: ghost,
      alpha: 0,
      scale: 0.4,
      duration: 200,
      onComplete: () => ghost.destroy(),
    });
  }

  /** Run the flight of a match-winning throw in slow motion. */
  async slowMotion<T>(run: () => Promise<T>): Promise<T> {
    if (this.calm) return run();
    const tweens = this.scene.tweens;
    tweens.timeScale = 0.45;
    try {
      return await run();
    } finally {
      tweens.timeScale = 1;
    }
  }
}
