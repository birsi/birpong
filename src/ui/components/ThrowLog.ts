import type { LogTurn } from "../../match/viewModels";
import { el } from "../dom";

/**
 * The last few turns, newest on top: one row per turn, its balls side by side. Every width is
 * fixed, so the card keeps its size from the first throw on; balls back wrap to a second line.
 */
export class ThrowLog {
  readonly root = el("section", "card card--log log");
  private readonly grid = el("div", "log__grid");

  constructor() {
    this.root.ariaLabel = "Last throws";
    this.root.append(el("h2", "label", "Last throws"), this.grid);
  }

  update(turns: LogTurn[]): void {
    if (turns.length === 0) {
      this.grid.replaceChildren(el("p", "log__empty", "No throws yet."));
      return;
    }
    const rows: HTMLElement[] = [];
    turns.forEach((turn, age) => {
      const fade = `log__cell--age${Math.min(age, 3)}`;
      const balls = el("div", `log__balls ${fade}`);
      for (const ball of turn.balls) {
        const pending =
          ball.outcome === "pending" ? ". The cup is removed at the end of the turn" : "";
        const cups = ball.result === "Hit ×2" ? ", 2 cups" : "";
        const cell = el("div", `log__ball log__ball--${ball.outcome}`);
        cell.setAttribute("role", "img");
        cell.ariaLabel = `${turn.who}, ball ${ball.n}, ${ball.shot}: ${ball.outcome === "miss" ? "miss" : "hit"}${cups}${pending}`;
        if (pending) cell.title = `Hit${pending}.`;
        cell.append(
          el("i", "log__dot"),
          el("span", "log__shot", ball.shot),
          el("span", "log__result", ball.result),
        );
        balls.append(cell);
      }
      rows.push(
        el("span", `log__turn ${fade}`, `Turn ${turn.turn}`),
        el("span", `${turn.mine ? "tag" : "tag tag--b"} ${fade}`, turn.tag),
        balls,
      );
    });
    this.grid.replaceChildren(...rows);
  }
}
