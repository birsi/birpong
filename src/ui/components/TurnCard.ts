import type { TurnView } from "../../match/viewModels";
import { el } from "../dom";

/**
 * The turn title with the two balls under it, always in the same two lines. What just happened
 * goes in `status`, a one-line strip the match page puts above the table.
 */
export class TurnCard {
  readonly root = el("section", "card card--turn");
  readonly status = el("p", "status");

  constructor() {
    this.root.ariaLabel = "Turn";
    this.status.setAttribute("role", "status");
  }

  update(view: TurnView): void {
    const balls = el("div", "turn__balls");
    for (const ball of view.balls ?? []) {
      const item = el("span", `turn__ball turn__ball--${ball.kind}`);
      item.ariaLabel = ball.label;
      item.append(el("i"), el("span", undefined, ball.name));
      balls.append(item);
    }
    this.root.replaceChildren(el("span", "turn__title", view.title), balls);
    this.status.textContent = view.text;
  }
}
