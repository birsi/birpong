import { safeStorage } from "../storage/safeStorage";

const KEY = "birpong.sound";

type Wave = OscillatorType;

/**
 * Every sound is synthesised with Web Audio, so there are no files to load.
 * Browsers only allow audio after a user gesture: the context starts on the first pointer or key press.
 */
export class Sfx {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private muted: boolean;

  constructor(private readonly storage: Storage | null = safeStorage()) {
    this.muted = this.read();
  }

  get isMuted(): boolean {
    return this.muted;
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    try {
      this.storage?.setItem(KEY, muted ? "off" : "on");
    } catch {
      // Storage full or blocked: the choice lasts for this visit only.
    }
    if (this.master) this.master.gain.value = muted ? 0 : 1;
  }

  /** Call once at startup: creates the audio context on the first user gesture. */
  unlockOnGesture(target: EventTarget = window): void {
    const unlock = () => {
      this.context();
      void this.ctx?.resume();
    };
    target.addEventListener("pointerdown", unlock, { passive: true });
    target.addEventListener("keydown", unlock);
  }

  /** The ball leaving the hand: a short airy swish. */
  throw(): void {
    this.noiseBurst({ duration: 0.16, from: 900, to: 2400, gain: 0.12, q: 0.8 });
  }

  /** The ball hitting the table: a dry, high tock. */
  tap(strength = 1): void {
    this.tone({ wave: "triangle", from: 1500, to: 900, duration: 0.05, gain: 0.22 * strength });
    this.noiseBurst({ duration: 0.02, from: 3000, to: 3000, gain: 0.08 * strength, q: 2 });
  }

  /** The ball clipping a plastic rim. */
  rim(): void {
    this.tone({ wave: "square", from: 620, to: 560, duration: 0.12, gain: 0.07 });
    this.tone({ wave: "triangle", from: 1240, to: 1180, duration: 0.18, gain: 0.08 });
    this.tap(0.6);
  }

  /** The ball landing in a cup. */
  plop(big = false): void {
    this.tone({ wave: "sine", from: 700, to: 140, duration: 0.18, gain: big ? 0.45 : 0.35 });
    this.noiseBurst({ duration: 0.25, from: 1200, to: 300, gain: big ? 0.2 : 0.14, q: 0.7 });
  }

  /** Cups sliding into a new rack. */
  slide(): void {
    this.noiseBurst({ duration: 0.25, from: 500, to: 900, gain: 0.05, q: 1.2 });
  }

  /** A small UI click, for picking the second cup. */
  click(): void {
    this.tone({ wave: "square", from: 1800, to: 1800, duration: 0.025, gain: 0.05 });
  }

  ballsBack(): void {
    this.melody([784, 1175], 0.09, "square", 0.08);
  }

  win(): void {
    this.melody([523, 659, 784, 1047, 784, 1047], 0.11, "square", 0.09);
  }

  lose(): void {
    this.melody([392, 330, 262], 0.18, "triangle", 0.12);
  }

  private read(): boolean {
    try {
      return this.storage?.getItem(KEY) === "off";
    } catch {
      return false;
    }
  }

  private context(): AudioContext | null {
    if (this.ctx) return this.ctx;
    const Ctor = globalThis.AudioContext;
    if (!Ctor) return null;
    this.ctx = new Ctor();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 1;
    this.master.connect(this.ctx.destination);
    const length = this.ctx.sampleRate;
    this.noise = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = this.noise.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
    return this.ctx;
  }

  /** The context, only once it is running and sound is on. */
  private live(): AudioContext | null {
    if (this.muted || !this.ctx || this.ctx.state !== "running") return null;
    return this.ctx;
  }

  private envelope(ctx: AudioContext, at: number, duration: number, gain: number): GainNode {
    const node = ctx.createGain();
    node.gain.setValueAtTime(0.0001, at);
    node.gain.exponentialRampToValueAtTime(gain, at + 0.004);
    node.gain.exponentialRampToValueAtTime(0.0001, at + duration);
    node.connect(this.master!);
    return node;
  }

  private tone(o: {
    wave: Wave;
    from: number;
    to: number;
    duration: number;
    gain: number;
    delay?: number;
  }): void {
    const ctx = this.live();
    if (!ctx) return;
    const at = ctx.currentTime + (o.delay ?? 0);
    const osc = ctx.createOscillator();
    osc.type = o.wave;
    osc.frequency.setValueAtTime(o.from, at);
    osc.frequency.exponentialRampToValueAtTime(o.to, at + o.duration);
    osc.connect(this.envelope(ctx, at, o.duration, o.gain));
    osc.start(at);
    osc.stop(at + o.duration + 0.02);
  }

  private noiseBurst(o: {
    duration: number;
    from: number;
    to: number;
    gain: number;
    q: number;
  }): void {
    const ctx = this.live();
    if (!ctx || !this.noise) return;
    const at = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.Q.value = o.q;
    filter.frequency.setValueAtTime(o.from, at);
    filter.frequency.exponentialRampToValueAtTime(o.to, at + o.duration);
    src.connect(filter).connect(this.envelope(ctx, at, o.duration, o.gain));
    src.start(at, Math.random() * 0.5);
    src.stop(at + o.duration + 0.02);
  }

  private melody(notes: number[], step: number, wave: Wave, gain: number): void {
    notes.forEach((hz, i) =>
      this.tone({ wave, from: hz, to: hz, duration: step * 1.6, gain, delay: i * step }),
    );
  }
}

export const sfx = new Sfx();
