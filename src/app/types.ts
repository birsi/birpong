import type { CpuLevel } from "../domain/cpu";
import type { Side } from "../domain/engine";

export interface Screen {
  destroy(): void;
}

export interface Navigator {
  home(notice?: string): void;
  firstThrow(level: CpuLevel): void;
  match(level: CpuLevel, first: Side): void;
  stats(): void;
  createRoom(): void;
  joinRoom(code: string): void;
  startOnline(first: Side): void;
}
