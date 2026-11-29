export type LanguageKey =
  | "javascript"
  | "typescript"
  | "python"
  | "java"
  | "go"
  | "rust"
  | "cpp"
  | "html";

export type Experience = "first" | "few";
export type Interest = "docs" | "bugs" | "features" | "any";

export interface Preferences {
  languages: LanguageKey[];
  experience?: Experience;
  interest?: Interest;
}

/** Raw signals about one issue, collected from the GitHub API. */
export interface IssueSignals {
  comments: number;
  createdAt: string; // ISO date
  labels: string[];
  claimed: boolean; // someone already said "I'll take this"
  repoPushedAt: string | null; // last commit to the repo (null = unknown)
  hasContributing: boolean | null; // null = unknown
}

export interface ScoreReason {
  key: "unclaimed" | "active" | "fresh" | "quiet" | "welcoming";
  label: string;
  points: number;
}

export interface ScoredIssue {
  id: number;
  title: string;
  url: string;
  repo: string; // owner/name
  repoUrl: string;
  language: LanguageKey;
  labels: string[];
  comments: number;
  createdAt: string;
  score: number; // 0-100 Beginner-Ready Score
  reasons: ScoreReason[];
}

export interface IssuesResponse {
  issues: ScoredIssue[];
  source: "github" | "sample";
  enriched: boolean; // false when no GITHUB_TOKEN: repo-level signals skipped
  warning?: string;
}
