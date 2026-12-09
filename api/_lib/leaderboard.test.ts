// Lives in _lib so Vercel does not deploy it as a route.
import { describe, expect, it } from "vitest";
import { GET, POST } from "../leaderboard";

const post = (body: unknown) =>
  POST(new Request("http://x/api/leaderboard", { method: "POST", body: JSON.stringify(body) }));

describe("/api/leaderboard", () => {
  it("counts a win once and lists it", async () => {
    const res = await post({ matchId: "t1", name: "  Anna ", won: true, opponent: "CPU hard" });
    expect(res.status).toBe(200);
    await post({ matchId: "t1", name: "Anna", won: true, opponent: "CPU hard" }); // resent
    await post({ matchId: "t2", name: "anna", won: false, opponent: "CPU hard" });
    const body = (await (await GET()).json()) as { rows: unknown[] };
    expect(body.rows).toContainEqual({
      name: "anna",
      played: 2,
      won: 1,
      lost: 1,
      rival: { name: "CPU hard", played: 2 },
    });
  });

  it("stores a blocked opponent name as Opponent", async () => {
    await post({ matchId: "t5", name: "Cleo", won: true, opponent: "fuckface" });
    const body = (await (await GET()).json()) as { rows: { name: string; rival: unknown }[] };
    expect(body.rows.find((r) => r.name === "Cleo")?.rival).toEqual({
      name: "Opponent",
      played: 1,
    });
  });

  it("does not count names that break the rules, even if the browser let them through", async () => {
    expect((await post({ matchId: "t3", name: "fuckface", won: true })).status).toBe(422);
    expect((await post({ matchId: "t4", name: "x", won: true })).status).toBe(422);
    expect((await post({ bad: true })).status).toBe(400);
    const body = (await (await GET()).json()) as { rows: { name: string }[] };
    expect(body.rows.map((r) => r.name)).not.toContain("fuckface");
  });
});
