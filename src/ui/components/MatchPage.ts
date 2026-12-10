import { sfx } from "../../audio/Sfx";
import { button, el } from "../dom";
import { canLockLandscape, enterLandscape } from "../landscape";
import type { ScoreCard } from "./ScoreCard";
import type { ShotPanel } from "./ShotPanel";
import type { ThrowLog } from "./ThrowLog";
import type { TurnCard } from "./TurnCard";

export const RULES_URL = "https://www.beerpongaustria.com/beer-pong-austria-game-rules/";

export interface MatchPageParts {
  scoreA: ScoreCard;
  turn: TurnCard;
  scoreB: ScoreCard;
  shotPanel: ShotPanel;
  log: ThrowLog;
}

export class MatchPage {
  readonly arena = el("div", "arena");

  constructor(
    root: HTMLElement,
    parts: MatchPageParts,
    header: { mode: string; onLeave: () => void },
  ) {
    this.arena.setAttribute("role", "img");
    this.arena.ariaLabel =
      "Beer pong table seen from above. Drag back from the glowing ball to throw.";

    const brand = el("div", "match__brand");
    brand.append(el("span", "wordmark", "BIRPONG"), el("span", "chip", header.mode));
    const bar = el("header", "match__bar");
    const nav = el("nav", "match__nav");
    const rules = el("a", "btn", "Rules");
    rules.href = RULES_URL;
    rules.target = "_blank";
    rules.rel = "noreferrer";
    nav.append(soundToggle(), rules, button("btn", "Leave match", header.onLeave));
    bar.append(brand, nav);

    const scores = el("div", "row row--scores");
    scores.append(parts.scoreA.root, parts.turn.root, parts.scoreB.root);
    const lower = el("div", "row row--lower");
    lower.append(parts.shotPanel.root, parts.log.root);

    const inner = el("div", "match__inner");
    inner.append(bar, scores, parts.turn.status, this.arena, lower);
    const page = el("div", "match");
    page.append(inner, rotatePrompt(page));
    root.replaceChildren(page);
  }
}

function soundToggle(): HTMLButtonElement {
  const paint = () => {
    toggle.textContent = sfx.isMuted ? "Sound off" : "Sound on";
    toggle.ariaPressed = String(!sfx.isMuted);
  };
  const toggle = button("btn", "", () => {
    sfx.setMuted(!sfx.isMuted);
    paint();
  });
  paint();
  return toggle;
}

/** Shown on phones held upright, where the table would be a thin strip. */
function rotatePrompt(page: HTMLElement): HTMLElement {
  const prompt = el("div", "rotate");
  prompt.setAttribute("role", "dialog");
  prompt.ariaLabel = "Turn your phone sideways";
  const icon = el("div", "rotate__phone");
  icon.ariaHidden = "true";
  const actions = el("div", "rotate__actions");
  if (canLockLandscape()) {
    actions.append(button("btn btn--primary", "Go landscape", () => enterLandscape()));
  }
  actions.append(button("btn", "Play upright anyway", () => page.classList.add("match--upright")));
  prompt.append(
    icon,
    el("h2", "display", "TURN YOUR PHONE"),
    el("p", "muted", "The table needs the width. Hold your phone sideways to play."),
    actions,
  );
  return prompt;
}
