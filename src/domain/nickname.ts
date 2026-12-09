// The leaderboard API on the server uses this file too, so local imports carry a .js extension.
import { onWordlist } from "./wordlist.js";

export const MIN_NICKNAME = 2;
export const MAX_NICKNAME = 16;
/** Names that say nothing about who is playing; "guest" is what everyone would pick otherwise. */
const RESERVED = ["guest", "you", "cpu", "player", "opponent"];

export const NAME_NOT_ALLOWED = "That name is not allowed. Please pick another one.";

export type NameCheck = { ok: true; name: string } | { ok: false; reason: string };

export function checkNickname(raw: string): NameCheck {
  const name = raw.trim().replace(/\s+/g, " ");
  if (name.length === 0) return { ok: false, reason: "Please enter your name to play." };
  if (name.length < MIN_NICKNAME || name.length > MAX_NICKNAME) {
    return { ok: false, reason: `Pick a name with ${MIN_NICKNAME} to ${MAX_NICKNAME} characters.` };
  }
  if (RESERVED.includes(name.toLowerCase())) {
    return { ok: false, reason: `"${name}" is not a real name. Pick your own.` };
  }
  if (onWordlist(name)) return { ok: false, reason: NAME_NOT_ALLOWED };
  return { ok: true, name };
}

export const nameKey = (name: string): string => name.trim().replace(/\s+/g, " ").toLowerCase();
