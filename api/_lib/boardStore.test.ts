// Lives in _lib so Vercel does not deploy it as a route.
import { describe, expect, it } from "vitest";
import { memoryStore } from "./boardStore";

describe("memoryStore", () => {
  it("starts empty", async () => {
    expect(await memoryStore().load()).toEqual({ value: null, version: null });
  });

  it("refuses a write based on a stale read", async () => {
    const store = memoryStore();
    const first = await store.load();
    const second = await store.load();
    expect(await store.save({ n: 1 }, first.version)).toBe(true);
    expect(await store.save({ n: 2 }, second.version)).toBe(false);
    expect((await store.load()).value).toEqual({ n: 1 });
  });

  it("hands out copies, not the stored object", async () => {
    const store = memoryStore();
    await store.save({ n: 1 }, null);
    const { value } = await store.load();
    (value as { n: number }).n = 99;
    expect((await store.load()).value).toEqual({ n: 1 });
  });
});
