import type { CpuLevel } from "../domain/cpu";
import type { Side, State } from "../domain/engine";
import { summarizeMatch } from "../domain/stats";
import { OnlineDriver, SoloDriver, type MatchDriver } from "../match/drivers";
import { MatchController } from "../match/MatchController";
import { joinTrysteroRoom } from "../online/link";
import { OnlineSession } from "../online/OnlineSession";
import { generateRoomCode } from "../online/roomCode";
import { HttpLeaderboardApi, type LeaderboardApi } from "../storage/LeaderboardApi";
import { LocalProfileStore, type ProfileStore } from "../storage/ProfileStore";
import { LocalStatsStore, type StatsStore } from "../storage/StatsStore";
import { FirstThrowScreen } from "./screens/FirstThrowScreen";
import { HomeScreen, type HomeOptions } from "./screens/HomeScreen";
import { LobbyScreen } from "./screens/LobbyScreen";
import { ResultScreen } from "./screens/ResultScreen";
import { StatsScreen } from "./screens/StatsScreen";
import { enterLandscape, exitLandscape } from "../ui/landscape";
import type { Navigator, Screen } from "./types";

const LEFT_ROOM = "The other player left the room.";
const OUT_OF_SYNC = "The match got out of sync, so it was stopped.";

interface Room {
  session: OnlineSession;
  code: string;
}

export class App implements Navigator {
  private current: Screen | null = null;
  private room: Room | null = null;

  constructor(
    private readonly root: HTMLElement,
    private readonly profile: ProfileStore = new LocalProfileStore(),
    private readonly store: StatsStore = new LocalStatsStore(),
    private readonly leaderboard: LeaderboardApi = new HttpLeaderboardApi(),
  ) {
    this.home();
  }

  home(notice?: string): void {
    this.showHome({ notice });
  }

  private showHome(options: HomeOptions): void {
    this.leaveRoom();
    this.show(() => new HomeScreen(this.root, this, this.profile, this.leaderboard, options));
  }

  firstThrow(level: CpuLevel): void {
    const name = this.profile.nickname();
    if (!name) return this.home();
    this.show(() => new FirstThrowScreen(this.root, this, level, name));
  }

  match(level: CpuLevel, first: Side): void {
    const name = this.profile.nickname();
    if (!name) return this.home();
    this.playMatch(first, new SoloDriver(name, level, Date.now()), () => this.firstThrow(level));
  }

  stats(): void {
    this.show(() => new StatsScreen(this.root, this, this.profile, this.store));
  }

  createRoom(): void {
    this.openRoom(generateRoomCode(), "host");
  }

  joinRoom(code: string): void {
    if (!this.profile.nickname()) return this.showHome({ invite: code });
    this.openRoom(code, "guest");
  }

  startOnline(first: Side): void {
    const room = this.room;
    if (!room) return;
    const driver = new OnlineDriver(room.session, room.session.nickname);
    this.playMatch(first, driver, () => this.requestRematch(room));
  }

  private openRoom(code: string, role: "host" | "guest"): void {
    const name = this.profile.nickname();
    if (!name) return this.home();
    this.leaveRoom();
    const session = new OnlineSession(joinTrysteroRoom(code), role, name);
    this.room = { session, code };
    this.showLobby(this.room);
  }

  private showLobby({ session, code }: Room): void {
    this.show(() => new LobbyScreen(this.root, this, session, code));
  }

  private requestRematch(room: Room): void {
    const off = room.session.rematch.on(() => {
      off();
      this.showLobby(room);
    });
    room.session.requestRematch();
  }

  private leaveRoom(): void {
    this.room?.session.leave();
    this.room = null;
  }

  private playMatch(first: Side, driver: MatchDriver, rematch: () => void): void {
    enterLandscape();
    this.show(() => {
      const match = new MatchController(this.root, first, driver, {
        onFinished: (state) => this.finish(state, driver, rematch),
        onLeave: () => this.home(),
        onOpponentLeft: () => this.home(LEFT_ROOM),
        onOutOfSync: () => this.home(OUT_OF_SYNC),
      });
      return {
        destroy: () => {
          match.destroy();
          exitLandscape();
        },
      };
    });
  }

  private finish(state: State, driver: MatchDriver, rematch: () => void): void {
    const date = new Date().toISOString();
    const record = summarizeMatch(state, driver.localSide, {
      id: `${date}-${Math.random().toString(36).slice(2, 8)}`,
      date,
      mode: driver.mode,
      opponent: driver.recordOpponent,
    });
    this.store.add(record);
    // Each player's own browser reports their own result to the shared board.
    void this.leaderboard.submit({
      matchId: record.id,
      name: driver.nickname,
      won: record.result === "win",
      opponent: record.opponent,
    });

    const session = this.room?.session;
    const offLeft = session?.changed.on(() => {
      if (session.status === "closed") this.home(LEFT_ROOM);
    });
    this.show(() => {
      const screen = new ResultScreen(this.root, this, {
        record,
        state,
        nickname: driver.nickname,
        opponentLabel: driver.recordOpponent,
        modeLabel: driver.modeLabel,
        localSide: driver.localSide,
        online: driver.mode === "online",
        onRematch: rematch,
      });
      return {
        destroy: () => {
          offLeft?.();
          screen.destroy();
        },
      };
    });
  }

  private show(create: () => Screen): void {
    this.current?.destroy();
    this.root.replaceChildren();
    this.current = create();
  }
}
