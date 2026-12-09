// No imports: the leaderboard API on the server uses this file too.

/** How often a player has met one opponent. */
export interface OpponentCount {
  /** Latest spelling: "CPU hard" or an online nickname. */
  name: string;
  played: number;
}

/** One player as the server keeps them. */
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

/** One player on the leaderboard, as the page shows them. */
export interface BoardRow {
  name: string;
  played: number;
  won: number;
  lost: number;
  /** The opponent this player has met most often, or null if none is known. */
  rival: OpponentCount | null;
}

/** The whole leaderboard as the server keeps it. */
export interface Board {
  /** ISO date the board started. */
  since: string;
  /** Keyed by the lowercase name, so "Anna" and "anna" are one player. */
  players: Record<string, PlayerEntry>;
  /** Match ids already counted, newest last, so a resent result is not counted twice. */
  seen: string[];
}

/** One finished match, reported by the browser of the player it is about. */
export interface BoardResult {
  matchId: string;
  name: string;
  won: boolean;
  /** Who the match was against: "CPU hard" or the online opponent's nickname. */
  opponent?: string;
}

export const BOARD_SIZE = 10;
/** How many match ids are remembered for spotting resends. */
export const SEEN_LIMIT = 2000;
export const MAX_MATCH_ID = 64;
/** Opponents kept per player; past this the least played one is dropped to keep the board small. */
export const MAX_OPPONENTS = 20;
export const MAX_OPPONENT_NAME = 16;

export const emptyBoard = (since: string): Board => ({ since, players: {}, seen: [] });

const keyOf = (name: string): string => name.trim().replace(/\s+/g, " ").toLowerCase();

/** Add one match against `name` to a player's opponent counts, keeping at most MAX_OPPONENTS. */
function countOpponent(
  opponents: Record<string, OpponentCount>,
  name: string,
): Record<string, OpponentCount> {
  const key = keyOf(name);
  const next = { ...opponents, [key]: { name, played: (opponents[key]?.played ?? 0) + 1 } };
  const keys = Object.keys(next);
  if (keys.length <= MAX_OPPONENTS) return next;
  const drop = keys
    .filter((k) => k !== key)
    .reduce((least, k) => (next[k]!.played < next[least]!.played ? k : least));
  delete next[drop];
  return next;
}

/** Count a result. A match id that was already counted leaves the board unchanged. */
export function addResult(board: Board, result: BoardResult): Board {
  if (board.seen.includes(result.matchId)) return board;
  const key = keyOf(result.name);
  const before: PlayerEntry = board.players[key] ?? { name: result.name, played: 0, won: 0 };
  const entry: PlayerEntry = {
    name: result.name, // the latest spelling wins
    played: before.played + 1,
    won: before.won + (result.won ? 1 : 0),
  };
  const opponents = result.opponent
    ? countOpponent(before.opponents ?? {}, result.opponent)
    : before.opponents;
  if (opponents) entry.opponents = opponents;
  return {
    since: board.since,
    players: { ...board.players, [key]: entry },
    seen: [...board.seen, result.matchId].slice(-SEEN_LIMIT),
  };
}

/** The opponent met most often; on a tie, the first by name. */
function rivalOf(entry: PlayerEntry): OpponentCount | null {
  const all = Object.values(entry.opponents ?? {});
  if (all.length === 0) return null;
  return all.reduce((best, o) =>
    o.played > best.played || (o.played === best.played && o.name.localeCompare(best.name) < 0)
      ? o
      : best,
  );
}

/**
 * The top of the board: most wins first; on equal wins the better win rate, then fewer matches,
 * then the name. Players without a win are not shown.
 */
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
