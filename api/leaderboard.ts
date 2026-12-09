import { getCache } from "@vercel/functions";
import {
  addResult,
  emptyBoard,
  parseResult,
  topRows,
  type Board,
} from "../src/domain/leaderboard/board.js";
import { checkNickname } from "../src/domain/nickname.js";
import { onWordlist } from "../src/domain/wordlist.js";
import { json, readJson } from "./_lib/http.js";

/**
 * Bump the version when the shape of `Board` changes in a way old boards cannot be read with: the
 * new code then starts a fresh board instead of misreading the old one.
 */
const BOARD_KEY = "board:v1";
const BOARD_TTL_S = 60 * 60 * 24 * 90;

const HIDDEN_OPPONENT = "Opponent";

const cache = () => getCache({ namespace: "birpong-leaderboard" });

const saveBoard = (board: Board) =>
  cache().set(BOARD_KEY, board, { ttl: BOARD_TTL_S, name: "leaderboard" });

const looksLikeBoard = (value: unknown): value is Board => {
  const b = value as Partial<Board> | null;
  return (
    typeof b === "object" &&
    b !== null &&
    typeof b.since === "string" &&
    typeof b.players === "object" &&
    b.players !== null &&
    Array.isArray(b.seen)
  );
};

/** The current board. With none saved, the first request saves an empty one, fixing its start date. */
async function loadBoard(): Promise<Board> {
  const saved: unknown = await cache().get(BOARD_KEY);
  if (looksLikeBoard(saved)) return saved;
  const board = emptyBoard(new Date().toISOString());
  await saveBoard(board);
  return board;
}

const view = (board: Board) => ({ since: board.since, rows: topRows(board) });

export async function GET(): Promise<Response> {
  return json(view(await loadBoard()));
}

export async function POST(request: Request): Promise<Response> {
  const result = parseResult(await readJson(request));
  if (!result) return json({ error: "Malformed result." }, 400);

  // The same name rules as in the browser, including the list of words that are not allowed. The
  // browser's check can be bypassed, so it runs again here before a name goes on the board.
  const check = checkNickname(result.name);
  if (!check.ok) return json({ error: check.reason }, 422);

  const before = await loadBoard();
  const opponent =
    result.opponent && onWordlist(result.opponent) ? HIDDEN_OPPONENT : result.opponent;
  const after = addResult(before, { ...result, name: check.name, opponent });
  if (after !== before) await saveBoard(after);
  return json(view(after));
}
