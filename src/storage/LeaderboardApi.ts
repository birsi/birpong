import type { BoardResult, BoardRow } from "../domain/leaderboard";

export interface LeaderboardView {
  /** ISO date the board started (it starts over with every deploy). */
  since: string;
  rows: BoardRow[];
}

/** The shared (almost) all-time leaderboard. */
export interface LeaderboardApi {
  /** The current top of the board, or null when it cannot be reached. */
  load(): Promise<LeaderboardView | null>;
  /** Count a finished match. Failures are swallowed: the board is a bonus, not part of the game. */
  submit(result: BoardResult): Promise<void>;
}

const REQUEST_TIMEOUT_MS = 10_000;

async function call(path: string, body?: unknown): Promise<Response | null> {
  try {
    return await fetch(path, {
      method: body === undefined ? "GET" : "POST",
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch {
    return null;
  }
}

const looksLikeView = (value: unknown): value is LeaderboardView => {
  const v = value as Partial<LeaderboardView> | null;
  return (
    typeof v === "object" && v !== null && typeof v.since === "string" && Array.isArray(v.rows)
  );
};

/** Talks to the API routes in `api/` on the same site. */
export class HttpLeaderboardApi implements LeaderboardApi {
  async load(): Promise<LeaderboardView | null> {
    const res = await call("/api/leaderboard");
    if (!res?.ok) return null;
    const body: unknown = await res.json().catch(() => null);
    return looksLikeView(body) ? body : null;
  }

  async submit(result: BoardResult): Promise<void> {
    await call("/api/leaderboard", result);
  }
}

/** No server: an empty board. Used in tests. */
export class OfflineLeaderboardApi implements LeaderboardApi {
  async load(): Promise<LeaderboardView | null> {
    return null;
  }
  async submit(): Promise<void> {}
}
