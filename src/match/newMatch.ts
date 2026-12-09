import { initialState, reduce, type Side, type State } from "../domain/engine";

export function newMatch(first: Side): State {
  return reduce(initialState(), {
    type: "rps",
    choices: first === 0 ? ["rock", "scissors"] : ["scissors", "rock"],
  });
}
