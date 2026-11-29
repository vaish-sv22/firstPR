import { LANGUAGES } from "./constants";
import { scoreIssue } from "./score";
import type { LanguageKey, ScoredIssue } from "./types";

/**
 * Fallback data used when GitHub is unreachable or rate-limited, or when
 * USE_SAMPLE_DATA=1. Repos are clearly fake ("sample-org/..."); the links go to
 * GitHub's real good-first-issue search for that language, so clicks still work.
 */
const TEMPLATES: { title: string; labels: string[]; comments: number; ageDays: number; pushedDays: number; contributing: boolean }[] = [
  { title: "Fix typos in the installation guide", labels: ["good first issue", "documentation"], comments: 0, ageDays: 3, pushedDays: 1, contributing: true },
  { title: "Add a loading spinner to the search page", labels: ["good first issue", "enhancement"], comments: 1, ageDays: 9, pushedDays: 4, contributing: true },
  { title: "Crash when the config file is empty", labels: ["good first issue", "bug"], comments: 2, ageDays: 20, pushedDays: 6, contributing: false },
  { title: "Write unit tests for the date formatter", labels: ["good first issue", "tests"], comments: 0, ageDays: 35, pushedDays: 12, contributing: true },
  { title: "Improve the error message for missing API key", labels: ["good first issue", "bug"], comments: 3, ageDays: 50, pushedDays: 25, contributing: true },
  { title: "Document the CLI flags in README", labels: ["good first issue", "documentation"], comments: 1, ageDays: 70, pushedDays: 40, contributing: false },
];

export function sampleIssues(langs: LanguageKey[]): ScoredIssue[] {
  const now = Date.now();
  const day = 24 * 60 * 60 * 1000;
  const out: ScoredIssue[] = [];
  langs.forEach((lang, li) => {
    const ghLang = LANGUAGES.find((l) => l.key === lang)!.github;
    TEMPLATES.forEach((t, ti) => {
      const createdAt = new Date(now - t.ageDays * day).toISOString();
      const { score, reasons } = scoreIssue({
        comments: t.comments,
        createdAt,
        labels: t.labels,
        claimed: false,
        repoPushedAt: new Date(now - t.pushedDays * day).toISOString(),
        hasContributing: t.contributing,
      });
      const repo = `sample-org/${lang}-project-${ti + 1}`;
      out.push({
        id: 1_000_000 + li * 100 + ti,
        title: t.title,
        url: `https://github.com/search?q=${encodeURIComponent(`label:"good first issue" is:open language:"${ghLang}"`)}&type=issues`,
        repo,
        repoUrl: `https://github.com/topics/${lang}`,
        language: lang,
        labels: t.labels,
        comments: t.comments,
        createdAt,
        score,
        reasons,
      });
    });
  });
  return out.sort((a, b) => b.score - a.score);
}
