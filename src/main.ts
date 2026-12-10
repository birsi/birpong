import { App } from "./app/App";
import { sfx } from "./audio/Sfx";
import { roomCodeFromSearch } from "./online/roomCode";
import "./ui/styles/theme.css";
import "./ui/styles/base.css";
import "./ui/styles/match.css";
import "./ui/styles/screens.css";

sfx.unlockOnGesture();

const root = document.getElementById("app");
if (root) {
  const app = new App(root);
  const code = roomCodeFromSearch(location.search);
  if (code) app.joinRoom(code);
}
