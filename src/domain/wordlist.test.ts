import { describe, expect, it } from "vitest";
import { onWordlist } from "./wordlist";

describe("wordlist", () => {
  it.each(["shithead", "fuckface", "sh1thead", "Bitch"])("blocks %s", (name) => {
    expect(onWordlist(name)).toBe(true);
  });

  it.each(["Anna", "Bierkönig", "Scunthorpe", "Pong Master", "Hans Peter", "Klaus"])(
    "allows %s",
    (name) => {
      expect(onWordlist(name)).toBe(false);
    },
  );
});
