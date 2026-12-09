import { describe, expect, it } from "vitest";
import { parseHexColor } from "./palette";

describe("parseHexColor", () => {
  it("parses six-digit hex", () => {
    expect(parseHexColor("#27d17f")).toBe(0x27d17f);
  });

  it("expands minified three-digit hex", () => {
    expect(parseHexColor("#fff")).toBe(0xffffff);
    expect(parseHexColor(" #f90 ")).toBe(0xff9900);
  });
});
