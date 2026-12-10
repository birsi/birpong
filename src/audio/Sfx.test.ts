import { describe, expect, it } from "vitest";
import { FakeStorage } from "../storage/FakeStorage";
import { Sfx } from "./Sfx";

describe("Sfx", () => {
  it("starts with sound on", () => {
    expect(new Sfx(new FakeStorage()).isMuted).toBe(false);
  });

  it("remembers muting across visits", () => {
    const storage = new FakeStorage();
    new Sfx(storage).setMuted(true);
    expect(new Sfx(storage).isMuted).toBe(true);
  });

  it("plays nothing, and does not throw, before audio is unlocked", () => {
    const sfx = new Sfx(new FakeStorage());
    expect(() => {
      sfx.throw();
      sfx.plop(true);
      sfx.win();
    }).not.toThrow();
  });
});
