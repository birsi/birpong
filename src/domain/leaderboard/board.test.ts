import { describe, expect, it } from "vitest";
import {
  MAX_OPPONENTS,
  MAX_PLAYERS,
  SEEN_LIMIT,
  addResult,
  emptyBoard,
  parseResult,
  topRows,
  type Board,
} from "./board";

const since = "2026-12-03T00:00:00.000Z";

describe("leaderboard", () => {
  it("counts wins and matches per player, ignoring case and spaces in the name", () => {
    let board = emptyBoard(since);
    board = addResult(board, { matchId: "a", name: "Anna", won: true });
    board = addResult(board, { matchId: "b", name: " anna ", won: false });
    board = addResult(board, { matchId: "c", name: "ANNA", won: true });
    expect(topRows(board)).toEqual([{ name: "ANNA", played: 3, won: 2, lost: 1, rival: null }]);
  });

  it("does not count the same match twice", () => {
    let board = emptyBoard(since);
    board = addResult(board, { matchId: "a", name: "Anna", won: true });
    const again = addResult(board, { matchId: "a", name: "Anna", won: true });
    expect(again).toBe(board);
  });

  it("ranks by wins, then win rate, then fewer matches, then name", () => {
    let board = emptyBoard(since);
    const add = (id: string, name: string, won: boolean) => {
      board = addResult(board, { matchId: id, name, won });
    };
    add("1", "Bo", true);
    add("2", "Bo", true);
    add("3", "Cy", true);
    add("4", "Cy", true);
    add("5", "Cy", false);
    add("6", "Al", true);
    add("7", "Di", true);
    add("8", "Ed", false);
    expect(topRows(board).map((r) => r.name)).toEqual(["Bo", "Cy", "Al", "Di"]);
  });

  it("keeps only the top rows and forgets old match ids", () => {
    let board = emptyBoard(since);
    for (let i = 0; i < SEEN_LIMIT + 5; i++) {
      board = addResult(board, { matchId: `m${i}`, name: `P${i % 20}`, won: true });
    }
    expect(topRows(board)).toHaveLength(10);
    expect(board.seen).toHaveLength(SEEN_LIMIT);
    expect(board.seen.at(-1)).toBe(`m${SEEN_LIMIT + 4}`);
  });

  it("shows the opponent each player met most, ignoring case in their names", () => {
    let board = emptyBoard(since);
    const add = (id: string, opponent?: string) => {
      board = addResult(board, { matchId: id, name: "Anna", won: true, opponent });
    };
    add("1", "CPU hard");
    add("2", "Bob");
    add("3", "bob");
    add("4");
    expect(topRows(board)[0]).toMatchObject({ played: 4, rival: { name: "bob", played: 2 } });
  });

  it("keeps a bounded number of opponents per player", () => {
    let board = emptyBoard(since);
    for (let i = 0; i < MAX_OPPONENTS + 5; i++) {
      board = addResult(board, { matchId: `m${i}`, name: "Anna", won: true, opponent: `P${i}` });
    }
    board = addResult(board, { matchId: "x1", name: "Anna", won: true, opponent: "Rival" });
    board = addResult(board, { matchId: "x2", name: "Anna", won: true, opponent: "Rival" });
    expect(Object.keys(board.players["anna"]!.opponents!)).toHaveLength(MAX_OPPONENTS);
    expect(topRows(board)[0]!.rival).toEqual({ name: "Rival", played: 2 });
  });

  it("reads boards saved before opponents were counted", () => {
    const old: Board = { since, players: { anna: { name: "Anna", played: 2, won: 1 } }, seen: [] };
    expect(topRows(old)).toEqual([{ name: "Anna", played: 2, won: 1, lost: 1, rival: null }]);
    const next = addResult(old, { matchId: "n", name: "Anna", won: false, opponent: "CPU easy" });
    expect(topRows(next)[0]).toMatchObject({ lost: 2, rival: { name: "CPU easy", played: 1 } });
  });

  it("rejects malformed results", () => {
    expect(parseResult({ matchId: "a", name: "Anna", won: true })).toEqual({
      matchId: "a",
      name: "Anna",
      won: true,
    });
    expect(parseResult(null)).toBeNull();
    expect(parseResult({ matchId: "", name: "Anna", won: true })).toBeNull();
    expect(parseResult({ matchId: "x".repeat(65), name: "Anna", won: true })).toBeNull();
    expect(parseResult({ matchId: "a", name: 3, won: true })).toBeNull();
    expect(parseResult({ matchId: "a", name: "Anna", won: "yes" })).toBeNull();
    expect(parseResult({ matchId: "a", name: "Anna", won: true, opponent: 5 })).toBeNull();
    expect(parseResult({ matchId: "a", name: "Anna", won: true, opponent: "  " })).toEqual({
      matchId: "a",
      name: "Anna",
      won: true,
    });
    expect(
      parseResult({ matchId: "a", name: "Anna", won: true, opponent: "x".repeat(40) })?.opponent,
    ).toHaveLength(16);
  });

  it("handles names that are also object property names", () => {
    let board = emptyBoard(since);
    for (const name of ["Constructor", "toString", "__proto__"]) {
      board = addResult(board, { matchId: name, name, won: true, opponent: "valueOf" });
    }
    expect(topRows(board).map((r) => [r.name, r.won, r.rival?.played])).toEqual([
      ["__proto__", 1, 1],
      ["Constructor", 1, 1],
      ["toString", 1, 1],
    ]);
  });

  it("keeps at most MAX_PLAYERS, dropping the weakest", () => {
    let board = emptyBoard(since);
    board = addResult(board, { matchId: "w", name: "Winner", won: true });
    for (let i = 0; i < MAX_PLAYERS + 5; i++) {
      board = addResult(board, { matchId: `m${i}`, name: `P${i}`, won: false });
    }
    expect(Object.keys(board.players)).toHaveLength(MAX_PLAYERS);
    expect(board.players["winner"]).toBeDefined();
    expect(board.players[`p${MAX_PLAYERS + 4}`]).toBeDefined();
  });
});
