/** `screen.orientation.lock` is missing from TypeScript's DOM types. */
type Lockable = ScreenOrientation & { lock?: (orientation: "landscape") => Promise<void> };

const orientation = (): Lockable | undefined =>
  globalThis.screen?.orientation as Lockable | undefined;

export const isTouchPhone = (): boolean =>
  globalThis.matchMedia?.(
    "(pointer: coarse) and (max-width: 940px), (pointer: coarse) and (max-height: 500px)",
  ).matches ?? false;

/**
 * Whether this browser can turn the page sideways by itself. Android Chrome can, in fullscreen;
 * iPhone Safari has no fullscreen for pages, so players there get the rotate prompt instead.
 */
export const canLockLandscape = (): boolean =>
  Boolean(document.fullscreenEnabled && typeof orientation()?.lock === "function");

/** Fullscreen, locked to landscape. Must run inside a tap or click. Fails quietly where unsupported. */
export function enterLandscape(): void {
  if (!isTouchPhone() || !canLockLandscape() || document.fullscreenElement) return;
  document.documentElement
    .requestFullscreen({ navigationUI: "hide" })
    .then(() => orientation()?.lock?.("landscape"))
    .catch(() => {});
}

export function exitLandscape(): void {
  try {
    orientation()?.unlock();
  } catch {
    // Not locked, or unsupported.
  }
  if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
}
