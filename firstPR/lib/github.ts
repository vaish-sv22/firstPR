import "server-only";
import { LANGUAGES } from "./constants";
import { commentClaimsIssue, MIN_SCORE_TO_SHOW, scoreIssue } from "./score";
import type { LanguageKey, ScoredIssue } from "./types";

const API = "https://api.github.com";
const CACHE_SECONDS = 15 * 60; // GitHub data is cached for 15 minutes
const ISSUES_PER_LANGUAGE = 30;

interface GhIssue {
  id: number;
  title: string;
  html_url: string;
  repository_url: string; // https://api.github.com/repos/owner/name
  comments: number;
  comments_url: string;
  created_at: string;
  labels: { name: string }[];
  pull_request?: unknown;
}

interface GhRepo {
  pushed_at: string | null;
  archived: boolean;
}

interface GhCommunity {
  files?: { contributing?: { html_url: string } | null };
}

function headers(): HeadersInit {
  const h: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": "firstpr-app",
  };
  if (process.env.GITHUB_TOKEN) h.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  return h;
}

async function gh<T>(url: string): Promise<T> {
  // next.revalidate uses Next's data cache, so repeated visitors don't
  // spend GitHub rate limit (important when the simulator runs).
  const res = await fetch(url, { headers: headers(), next: { revalidate: CACHE_SECONDS } });
  if (!res.ok) {
    const remaining = res.headers.get("x-ratelimit-remaining");
    throw new Error(`GitHub ${res.status} for ${url}${remaining === "0" ? " (rate limit hit)" : ""}`);
  }
  return res.json() as Promise<T>;
}

/** Run async jobs with a concurrency cap so we don't hammer GitHub. */
async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let next = 0;
  async function worker() {
    while (next < items.length) {
      const i = next++;
      out[i] = await fn(items[i]);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return out;
}

function searchQuery(lang: LanguageKey): string {
  const ghLang = LANGUAGES.find((l) => l.key === lang)!.github;
  return [
    'label:"good first issue"',
    "is:issue",
    "is:open",
    "no:assignee", // not assigned to anyone
    "-linked:pr", // no pull request already linked
    "archived:false",
    "comments:<=10", // crowded issues are usually taken
    `language:"${ghLang}"`,
  ].join(" ");
}

async function repoSignals(repoApiUrl: string) {
  const [repo, community] = await Promise.all([
    gh<GhRepo>(repoApiUrl).catch(() => null),
    gh<GhCommunity>(`${repoApiUrl}/community/profile`).catch(() => null),
  ]);
  return {
    pushedAt: repo?.pushed_at ?? null,
    archived: repo?.archived ?? false,
    hasContributing: community ? Boolean(community.files?.contributing) : null,
  };
}

async function isClaimed(issue: GhIssue): Promise<boolean> {
  if (issue.comments === 0) return false;
  const comments = await gh<{ body: string | null }[]>(`${issue.comments_url}?per_page=30`).catch(() => []);
  return comments.some((c) => commentClaimsIssue(c.body ?? ""));
}

/**
 * Fetch "good first issues" for one language and give each a Beginner-Ready Score.
 * With a GITHUB_TOKEN we also check each repo and each issue's comments.
 * Without a token (60 requests/hour) we only use the search result fields.
 */
export async function fetchScoredIssues(lang: LanguageKey): Promise<{ issues: ScoredIssue[]; enriched: boolean }> {
  const q = encodeURIComponent(searchQuery(lang));
  const search = await gh<{ items: GhIssue[] }>(
    `${API}/search/issues?q=${q}&sort=created&order=desc&per_page=${ISSUES_PER_LANGUAGE}`,
  );
  const items = search.items.filter((i) => !i.pull_request);
  const enriched = Boolean(process.env.GITHUB_TOKEN);

  // One lookup per repo, not per issue.
  const repoUrls = [...new Set(items.map((i) => i.repository_url))];
  const repoInfo = new Map<string, Awaited<ReturnType<typeof repoSignals>>>();
  if (enriched) {
    const infos = await mapLimit(repoUrls, 8, repoSignals);
    repoUrls.forEach((u, i) => repoInfo.set(u, infos[i]));
  }

  const claimed = enriched ? await mapLimit(items, 8, isClaimed) : items.map(() => false);

  const issues: ScoredIssue[] = [];
  items.forEach((item, idx) => {
    const info = repoInfo.get(item.repository_url);
    if (info?.archived) return;
    const labels = item.labels.map((l) => l.name);
    const { score, reasons } = scoreIssue({
      comments: item.comments,
      createdAt: item.created_at,
      labels,
      claimed: claimed[idx],
      repoPushedAt: info?.pushedAt ?? null,
      hasContributing: info?.hasContributing ?? null,
    });
    // Without repo data the max possible score is lower, so only filter when enriched.
    if (score === 0 || (enriched && score < MIN_SCORE_TO_SHOW)) return;

    const repo = item.repository_url.replace(`${API}/repos/`, "");
    issues.push({
      id: item.id,
      title: item.title,
      url: item.html_url,
      repo,
      repoUrl: `https://github.com/${repo}`,
      language: lang,
      labels,
      comments: item.comments,
      createdAt: item.created_at,
      score,
      reasons,
    });
  });

  issues.sort((a, b) => b.score - a.score);
  return { issues, enriched };
}
