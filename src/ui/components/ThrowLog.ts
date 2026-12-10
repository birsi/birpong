import type { LogTurn } from "../../match/viewModels";
import { el } from "../dom";

/** The last few turns, newest on top: one header per turn, one line per ball. */
export class ThrowLog {
  readonly root = el("section", "card card--log log");
  private readonly turns = el("ol", "log__turns");

  constructor() {
    this.root.ariaLabel = "Last throws";
    this.root.append(el("h2", "label", "Last throws"), this.turns);
  }

  update(turns: LogTurn[]): void {
    if (turns.length === 0) {
      this.turns.replaceChildren(el("li", "log__empty", "No throws yet."));
      return;
    }
    this.turns.replaceChildren(
      ...turns.map((turn) => {
        const head = el("div", "log__head");
        head.append(
          el("span", "log__turn", `Turn ${turn.turn}`),
          el("span", turn.mine ? "tag" : "tag tag--b", turn.tag),
        );
        const balls = el("ol", "log__balls");
        for (const ball of turn.balls) {
          const row = el("li", `log__ball log__ball--${ball.outcome}`);
          row.ariaLabel = `${turn.who}, ball ${ball.n}, ${ball.shot}: ${ball.result}`;
          row.append(
            el("i", "log__dot"),
            el("span", "log__n", `Ball ${ball.n}`),
            el("span", "log__shot", ball.shot),
            el("span", "log__result", ball.result),
          );
          balls.append(row);
        }
        const item = el("li", "log__group");
        item.append(head, balls);
        return item;
      }),
    );
  }
}
