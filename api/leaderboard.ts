import {
  addResult,
  emptyBoard,
  parseResult,
  topRows,
  type Board,
} from "../src/domain/leaderboard/board.js";
import { checkNickname } from "../src/domain/nickname.js";
import { onWordlist } from "../src/domain/wordlist.js";
import { blobStore, hasBlobToken, memoryStore, type DocStore } from "./_lib/boardStore.js";
import { json, readJson } from "./_lib/http.js";

/**
 * Bump the version when the shape of `Board` changes in a way old boards cannot be read with: the
 * new code then starts a fresh board instead of misreading the old one.
 */
const BOARD_PATH = "leaderboard/board-v1.json";
const SAVE_ATTEMPTS = 4;

const HIDDEN_OPPONENT = "Opponent";

// Only production has the Blob store's token, so previews and local dev never touch the real board.
const store: DocStore = hasBlobToken() ? blobStore(BOARD_PATH) : memoryStore();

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

interface Loaded {
  board: Board;
  version: string | null;
  /** True when nothing readable was stored, so `board` is a new empty one. */
  fresh: boolean;
}

async function loadBoard(): Promise<Loaded> {
  const { value, version } = await store.load();
  if (looksLikeBoard(value)) return { board: value, version, fresh: false };
  return { board: emptyBoard(new Date().toISOString()), version, fresh: true };
}

/**
 * Read the board, change it, and write it back only if nobody wrote in between; otherwise start
 * over. A change that returns the same board writes nothing, unless the board is new: saving it
 * fixes its start date.
 */
async function updateBoard(change: (board: Board) => Board): Promise<Board | null> {
  for (let attempt = 0; attempt < SAVE_ATTEMPTS; attempt++) {
    const { board, version, fresh } = await loadBoard();
    const next = change(board);
    if (next === board && !fresh) return board;
    if (await store.save(next, version)) return next;
  }
  return null;
}

const view = (board: Board) => ({ since: board.since, rows: topRows(board) });

export async function GET(): Promise<Response> {
  const board = await updateBoard((b) => b);
  return board ? json(view(board)) : json({ error: "Busy, try again." }, 503);
}

export async function POST(request: Request): Promise<Response> {
  const result = parseResult(await readJson(request));
  if (!result) return json({ error: "Malformed result." }, 400);

  // The same name rules as in the browser, including the list of words that are not allowed. The
  // browser's check can be bypassed, so it runs again here before a name goes on the board.
  const check = checkNickname(result.name);
  if (!check.ok) return json({ error: check.reason }, 422);

  const opponent =
    result.opponent && onWordlist(result.opponent) ? HIDDEN_OPPONENT : result.opponent;
  const board = await updateBoard((b) => addResult(b, { ...result, name: check.name, opponent }));
  return board ? json(view(board)) : json({ error: "Busy, try again." }, 503);
}
