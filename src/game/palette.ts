export interface Palette {
  surface: number;
  raised: number;
  muted: number;
  text: number;
  strong: number;
  accent: number;
  ground: number;
}

export const parseHexColor = (raw: string): number => {
  let hex = raw.trim().replace("#", "");
  if (hex.length === 3) hex = [...hex].map((c) => c + c).join("");
  return parseInt(hex, 16);
};

const token = (name: string): number =>
  parseHexColor(getComputedStyle(document.documentElement).getPropertyValue(`--color-${name}`));

export function readPalette(): Palette {
  return {
    surface: token("surface"),
    raised: token("surface-raised"),
    muted: token("text-muted"),
    text: token("text"),
    strong: token("text-strong"),
    accent: token("accent"),
    ground: token("ground-top"),
  };
}

export const toCssColor = (n: number): string => `#${n.toString(16).padStart(6, "0")}`;
