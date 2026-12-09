// No imports: the leaderboard API on the server uses this file too.

export interface OpponentCount {
  name: string;
  played: number;
}

export interface PlayerEntry {
  name: string;
  played: number;
  won: number;
  /**
   * Opponents met, keyed by lowercase name. Missing on boards saved before opponents were
   * counted, and for results sent by an older page that did not say who the opponent was.
   */
  opponents?: Record<string, OpponentCount>;
}

export interface BoardRow {
  name: string;
  played: number;
  won: number;
  lost: number;
  rival: OpponentCount | null;
}

export interface Board {
  since: string;
  players: Record<string, PlayerEntry>;
  seen: string[];
}

export interface BoardResult {
  matchId: string;
  name: string;
  won: boolean;
  opponent?: string;
}

export const BOARD_SIZE = 10;
export const SEEN_LIMIT = 2000;
export const MAX_MATCH_ID = 64;
export const MAX_OPPONENTS = 20;
export const MAX_PLAYERS = 1000;
export const MAX_OPPONENT_NAME = 16;

export const emptyBoard = (since: string): Board => ({ since, players: {}, seen: [] });

const keyOf = (name: string): string => name.trim().replace(/\s+/g, " ").toLowerCase();

function countOpponent(
  opponents: Record<string, OpponentCount>,
  name: string,
): Record<string, OpponentCount> {
  const key = keyOf(name);
  const next = {
    ...opponents,
    [key]: { name, played: (Object.hasOwn(opponents, key) ? opponents[key]!.played : 0) + 1 },
  };
  const keys = Object.keys(next);
  if (keys.length <= MAX_OPPONENTS) return next;
  const drop = keys
    .filter((k) => k !== key)
    .reduce((least, k) => (next[k]!.played < next[least]!.played ? k : least));
  delete next[drop];
  return next;
}

function weakestOther(players: Record<string, PlayerEntry>, keep: string): string {
  return Object.keys(players)
    .filter((k) => k !== keep)
    .reduce((weakest, k) => {
      const p = players[k]!;
      const w = players[weakest]!;
      return p.won < w.won || (p.won === w.won && p.played < w.played) ? k : weakest;
    });
}

export function addResult(board: Board, result: BoardResult): Board {
  if (board.seen.includes(result.matchId)) return board;
  const key = keyOf(result.name);
  const before: PlayerEntry = Object.hasOwn(board.players, key)
    ? board.players[key]!
    : { name: result.name, played: 0, won: 0 };
  const entry: PlayerEntry = {
    name: result.name,
    played: before.played + 1,
    won: before.won + (result.won ? 1 : 0),
  };
  const opponents = result.opponent
    ? countOpponent(before.opponents ?? {}, result.opponent)
    : before.opponents;
  if (opponents) entry.opponents = opponents;
  const players = { ...board.players, [key]: entry };
  // Results are not signed, so a script could add endless names: keep the board a fixed size.
  if (Object.keys(players).length > MAX_PLAYERS) delete players[weakestOther(players, key)];
  return {
    since: board.since,
    players,
    seen: [...board.seen, result.matchId].slice(-SEEN_LIMIT),
  };
}

function rivalOf(entry: PlayerEntry): OpponentCount | null {
  const all = Object.values(entry.opponents ?? {});
  if (all.length === 0) return null;
  return all.reduce((best, o) =>
    o.played > best.played || (o.played === best.played && o.name.localeCompare(best.name) < 0)
      ? o
      : best,
  );
}

export function topRows(board: Board, size = BOARD_SIZE): BoardRow[] {
  return Object.values(board.players)
    .filter((p) => p.won > 0)
    .sort(
      (a, b) =>
        b.won - a.won ||
        b.won / b.played - a.won / a.played ||
        a.played - b.played ||
        a.name.localeCompare(b.name),
    )
    .slice(0, size)
    .map((p) => ({
      name: p.name,
      played: p.played,
      won: p.won,
      lost: p.played - p.won,
      rival: rivalOf(p),
    }));
}

/**
 * Check the body of a result the browser sent. Returns null for anything malformed. A missing or
 * empty opponent is fine (older pages do not send one); a long one is cut to MAX_OPPONENT_NAME.
 */
export function parseResult(body: unknown): BoardResult | null {
  const b = body as Partial<Record<keyof BoardResult, unknown>> | null;
  if (typeof b !== "object" || b === null) return null;
  if (typeof b.matchId !== "string" || b.matchId.length === 0 || b.matchId.length > MAX_MATCH_ID)
    return null;
  if (typeof b.name !== "string" || typeof b.won !== "boolean") return null;
  if (b.opponent !== undefined && typeof b.opponent !== "string") return null;
  const result: BoardResult = { matchId: b.matchId, name: b.name, won: b.won };
  const opponent = b.opponent?.trim().replace(/\s+/g, " ").slice(0, MAX_OPPONENT_NAME);
  if (opponent) result.opponent = opponent;
  return result;
}
