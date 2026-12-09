import { checkNickname, type NameCheck } from "../domain/nickname";
import { safeStorage } from "./safeStorage";

export { MAX_NICKNAME, MIN_NICKNAME, checkNickname, type NameCheck } from "../domain/nickname";

const KEY = "birpong.profile";

export interface ProfileStore {
  nickname(): string | null;
  setNickname(raw: string): NameCheck;
}

export class LocalProfileStore implements ProfileStore {
  constructor(private readonly storage: Storage | null = safeStorage()) {}

  nickname(): string | null {
    try {
      const saved = this.storage?.getItem(KEY);
      if (!saved) return null;
      const check = checkNickname((JSON.parse(saved) as { nickname?: string }).nickname ?? "");
      return check.ok ? check.name : null;
    } catch {
      return null;
    }
  }

  setNickname(raw: string): NameCheck {
    const check = checkNickname(raw);
    if (!check.ok) return check;
    try {
      this.storage?.setItem(KEY, JSON.stringify({ nickname: check.name }));
    } catch {
      // Storage full or blocked: the name just is not remembered.
    }
    return check;
  }
}
