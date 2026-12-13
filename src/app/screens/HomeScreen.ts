import { CPU_LEVELS, type CpuLevel } from "../../domain/cpu";
import { MAX_NICKNAME, checkNickname, nameKey } from "../../domain/nickname";
import { levelLabel } from "../../match/narration";
import { isRoomCode, normalizeRoomCode } from "../../online/roomCode";
import type { LeaderboardApi, LeaderboardView } from "../../storage/LeaderboardApi";
import type { ProfileStore } from "../../storage/ProfileStore";
import { RULES_URL } from "../../ui/components/MatchPage";
import { createTableHero } from "../../ui/components/TableHero";
import { button, el, splitLetters } from "../../ui/dom";
import type { Navigator, Screen } from "../types";

const DEFAULT_LEVEL: CpuLevel = "medium";

export interface HomeOptions {
  notice?: string;
  invite?: string;
}

/**
 * The big title. Hovering it starts a colour ripple; once the cursor leaves, each letter finishes the
 * cycle it is in and settles back to white instead of snapping.
 */
const AUTHOR_URL = "https://github.com/birsi";

function credit(): HTMLElement {
  const link = el("a", undefined, "Birsi");
  link.href = AUTHOR_URL;
  link.target = "_blank";
  link.rel = "noreferrer";
  const line = el("p", "credit", "Built with <3 by ");
  line.append(link);
  return line;
}

function heroTitle(text: string): HTMLHeadingElement {
  const title = splitLetters(el("h1", "display display--hero"), text, "hero__letter");
  const letters = [...title.children] as HTMLElement[];
  let hovered = false;
  title.addEventListener("mouseenter", () => {
    hovered = true;
    for (const letter of letters) letter.classList.add("hero__letter--rippling");
  });
  title.addEventListener("mouseleave", () => {
    hovered = false;
  });
  for (const letter of letters) {
    letter.addEventListener("animationiteration", () => {
      if (!hovered) letter.classList.remove("hero__letter--rippling");
    });
  }
  return title;
}

export class HomeScreen implements Screen {
  private level: CpuLevel = DEFAULT_LEVEL;
  private readonly levelButtons = new Map<CpuLevel, HTMLButtonElement>();
  private readonly lockedCards: HTMLElement[] = [];
  private readonly nameCard = el("section", "card card--profile");
  private readonly nameLabel = el("span", "label");
  private readonly nameInput = el("input", "field field--name");
  private readonly nameHint = el("p", "hint");
  private readonly inviteButton: HTMLButtonElement | null;
  private attempted = false;
  private updateJoin: () => void = () => {};
  private readonly board = el("section", "card card--board");
  private destroyed = false;

  constructor(
    root: HTMLElement,
    private readonly nav: Navigator,
    private readonly profile: ProfileStore,
    private readonly leaderboard: LeaderboardApi,
    options: HomeOptions = {},
  ) {
    this.inviteButton = options.invite
      ? button("btn btn--primary", `JOIN ROOM ${options.invite}`, () => {
          if (this.named) this.nav.joinRoom(options.invite!);
          else this.demandName();
        })
      : null;

    const page = el("div", "page");
    if (options.notice) {
      const banner = el("p", "notice", options.notice);
      banner.setAttribute("role", "status");
      page.append(banner);
    }
    page.append(
      heroTitle("BIRPONG"),
      createTableHero(),
      this.profileCard(),
      this.modes(),
      this.board,
      credit(),
    );
    root.replaceChildren(page);
    this.renderLevels();
    this.refresh();
    this.loadBoard();
    if (!this.profile.nickname()) this.nameInput.focus();
  }

  destroy(): void {
    this.destroyed = true;
  }

  private profileCard(): HTMLElement {
    const input = this.nameInput;
    input.value = this.profile.nickname() ?? "";
    input.maxLength = MAX_NICKNAME + 4;
    input.placeholder = "Your name";
    input.autocomplete = "username";
    input.ariaLabel = "Your name";
    input.addEventListener("input", () => {
      this.attempted = true;
      this.profile.setNickname(input.value);
      this.refresh();
    });

    const who = el("div", "stack stack--grow");
    who.append(this.nameLabel, input, this.nameHint);

    const rules = el("a", "btn", "Rules");
    rules.href = RULES_URL;
    rules.target = "_blank";
    rules.rel = "noreferrer";
    const links = el("nav", "inline");
    if (this.inviteButton) links.append(this.inviteButton);
    links.append(
      button("btn", "Stats", () => this.nav.stats()),
      rules,
    );

    this.nameCard.append(who, links);
    return this.nameCard;
  }

  /**
   * Whether the name field holds a valid name right now. Valid names are saved as they are typed,
   * so this also means the saved name is the one in the field; an earlier saved name does not
   * count once the field has been cleared or changed to something invalid.
   */
  private get named(): boolean {
    return checkNickname(this.nameInput.value).ok;
  }

  private demandName(): void {
    this.attempted = true;
    this.refresh();
    this.nameInput.focus();
    this.nameCard.classList.remove("card--shake");
    void this.nameCard.offsetWidth; // restart the animation
    this.nameCard.classList.add("card--shake");
  }

  private refresh(): void {
    const typed = checkNickname(this.nameInput.value);
    const named = this.named;
    const showError = !typed.ok && this.attempted;

    this.nameCard.classList.toggle("card--needed", !named);
    this.nameLabel.textContent = named ? "Playing as" : "Who are you?";
    this.nameInput.classList.toggle("field--invalid", showError);
    this.nameInput.setAttribute("aria-invalid", String(showError));
    this.nameHint.classList.toggle("hint--error", showError);
    this.nameHint.setAttribute("role", showError ? "alert" : "status");

    if (typed.ok)
      this.nameHint.textContent = "Saved. Stats are kept under this name on this device.";
    else if (showError) this.nameHint.textContent = typed.reason;
    else this.nameHint.textContent = "Pick a name to play. No guests.";

    for (const card of this.lockedCards) card.classList.toggle("card--locked", !named);
    this.updateJoin();
  }

  private modes(): HTMLElement {
    const row = el("div", "grid grid--2");
    row.append(this.soloCard(), this.onlineCard());
    return row;
  }

  /**
   * Without a name nothing in a card works: any click or focus inside it asks for the name
   * instead. (Disabled buttons would just ignore the click and leave the player guessing.)
   */
  private needsName(card: HTMLElement): HTMLElement {
    this.lockedCards.push(card);
    card.addEventListener(
      "click",
      (e) => {
        if (this.named) return;
        e.preventDefault();
        e.stopPropagation();
        this.demandName();
      },
      true,
    );
    card.addEventListener("focusin", () => {
      if (!this.named) this.demandName();
    });
    return card;
  }

  private soloCard(): HTMLElement {
    const card = this.needsName(el("section", "card card--mode"));
    const levels = el("div", "segmented");
    for (const level of CPU_LEVELS) {
      const b = button("segmented__item", levelLabel(level), () => {
        this.level = level;
        this.renderLevels();
      });
      this.levelButtons.set(level, b);
      levels.append(b);
    }
    card.append(
      el("h2", "display", "SOLO"),
      el("p", "muted", "You against the CPU."),
      el("span", "label", "CPU level"),
      levels,
      button("btn btn--primary btn--block", "START MATCH", () => this.nav.firstThrow(this.level)),
    );
    return card;
  }

  private onlineCard(): HTMLElement {
    const card = this.needsName(el("section", "card card--mode"));
    const code = el("input", "field field--code");
    code.placeholder = "K7QM";
    code.maxLength = 8;
    code.autocomplete = "off";
    code.ariaLabel = "Room code";
    const join = el("button", "btn", "JOIN");
    const submit = () => {
      if (isRoomCode(code.value)) this.nav.joinRoom(code.value);
    };
    this.updateJoin = () => {
      join.disabled = this.named && !isRoomCode(code.value);
    };
    code.addEventListener("input", () => {
      code.value = normalizeRoomCode(code.value);
      this.updateJoin();
    });
    code.addEventListener("keydown", (e) => {
      if (e.key === "Enter") submit();
    });
    join.addEventListener("click", submit);
    const joinRow = el("div", "inline");
    joinRow.append(code, join);
    card.append(
      el("h2", "display", "ONLINE"),
      el("p", "muted", "One on one. Just share the room code."),
      el("span", "label", "Room code"),
      joinRow,
      button("btn btn--primary btn--block", "CREATE ROOM", () => this.nav.createRoom()),
    );
    return card;
  }

  private loadBoard(): void {
    this.renderBoard(undefined);
    void this.leaderboard.load().then((view) => {
      if (!this.destroyed) this.renderBoard(view);
    });
  }

  private renderBoard(view: LeaderboardView | null | undefined): void {
    const card = this.board;
    card.replaceChildren(
      el("h2", "display", "ALL-TIME HIGH"),
      el("p", "muted", "Most wins, solo and online, and who each player meets most."),
    );

    if (view === undefined) {
      card.append(el("p", "muted", "Loading…"));
    } else if (view === null) {
      card.append(el("p", "muted", "The leaderboard cannot be reached right now."));
    } else if (view.rows.length === 0) {
      card.append(el("p", "muted", "No wins yet. Win a match and your name goes up here."));
    } else {
      const me = this.profile.nickname();
      const table = el("table", "table table--board");
      const head = el("tr");
      for (const [h, cls] of [
        ["#", "num"],
        ["Player", ""],
        ["Wins", "num"],
        ["Losses", "num"],
        ["Win rate", "num rate"],
        ["Most played vs", "rival"],
      ] as const) {
        head.append(el("th", cls || undefined, h));
      }
      const thead = el("thead");
      thead.append(head);
      const body = el("tbody");
      view.rows.forEach((row, i) => {
        const tr = el("tr");
        const rivalText = () => {
          if (!row.rival) return ["–"];
          return [row.rival.name, el("span", "rival__count", ` · ${row.rival.played}`)];
        };
        const rival = el("td", "rival");
        rival.append(...rivalText());
        const player = el("td", "who__name");
        const under = el("span", "rival--under");
        if (row.rival) under.append("vs ", ...rivalText());
        player.append(row.name, under);
        if (me && nameKey(me) === nameKey(row.name)) tr.classList.add("is-me");
        tr.append(
          el("td", "num", String(i + 1)),
          player,
          el("td", "num win", String(row.won)),
          el("td", "num loss", String(row.lost)),
          el("td", "num rate", `${Math.round((row.won / row.played) * 100)}%`),
          rival,
        );
        body.append(tr);
      });
      table.append(thead, body);
      const scroll = el("div", "table-scroll");
      scroll.append(table);
      card.append(scroll);
    }

    // European day.month.year (09.12.2026), whatever the browser's locale.
    const started = view
      ? new Date(view.since).toLocaleDateString("de-AT", {
          day: "2-digit",
          month: "2-digit",
          year: "numeric",
        })
      : "";
    if (view) card.append(el("p", "fineprint", `Counting since ${started}.`));
  }

  private renderLevels(): void {
    for (const [level, b] of this.levelButtons) b.ariaPressed = String(level === this.level);
  }
}
