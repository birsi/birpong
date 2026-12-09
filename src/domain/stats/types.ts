export interface SideSummary {
  throws: number;
  hits: number;
  bounceHits: number;
  ballsBack: number;
  bestStreak: number;
  cupsSunk: number;
  rackHits: number[];
}

export interface MatchRecord {
  id: string;
  date: string;
  mode: "solo" | "online";
  opponent: string;
  result: "win" | "loss";
  you: SideSummary;
  opp: SideSummary;
}

export interface MatchMeta {
  id: string;
  date: string;
  mode: MatchRecord["mode"];
  opponent: string;
}

export interface Totals {
  matches: number;
  wins: number;
  winRate: number;
  hitRate: number;
  ballsBack: number;
  bestStreak: number;
  rackShare: number[];
  recent: MatchRecord[];
}
