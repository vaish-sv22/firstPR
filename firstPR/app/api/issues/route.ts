import { NextResponse } from "next/server";
import { DEFAULT_LANGUAGES, isLanguageKey } from "@/lib/constants";
import { fetchScoredIssues } from "@/lib/github";
import { sampleIssues } from "@/lib/sample";
import type { IssuesResponse, LanguageKey, ScoredIssue } from "@/lib/types";

const MAX_LANGUAGES = 3;
const MAX_RESULTS = 40;

/** In-memory cache on top of Next's fetch cache: one entry per language. */
const memo = new Map<LanguageKey, { at: number; issues: ScoredIssue[]; enriched: boolean }>();
const MEMO_MS = 15 * 60 * 1000;

async function forLanguage(lang: LanguageKey) {
  const hit = memo.get(lang);
  if (hit && Date.now() - hit.at < MEMO_MS) return hit;
  const fresh = await fetchScoredIssues(lang);
  const entry = { at: Date.now(), ...fresh };
  memo.set(lang, entry);
  return entry;
}

// GET /api/issues?lang=javascript,python
export async function GET(req: Request) {
  const param = new URL(req.url).searchParams.get("lang") ?? "";
  const langs = param
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(isLanguageKey)
    .slice(0, MAX_LANGUAGES);
  const languages: LanguageKey[] = langs.length ? [...new Set(langs)] : DEFAULT_LANGUAGES;

  if (process.env.USE_SAMPLE_DATA === "1") {
    return NextResponse.json<IssuesResponse>({ issues: sampleIssues(languages), source: "sample", enriched: true });
  }

  try {
    const results = await Promise.all(languages.map(forLanguage));
    // Interleave languages so one language doesn't fill the whole list.
    const merged: ScoredIssue[] = [];
    const seen = new Set<number>();
    for (const r of results) for (const i of r.issues) if (!seen.has(i.id)) { seen.add(i.id); merged.push(i); }
    merged.sort((a, b) => b.score - a.score);

    const enriched = results.every((r) => r.enriched);
    return NextResponse.json<IssuesResponse>({
      issues: merged.slice(0, MAX_RESULTS),
      source: "github",
      enriched,
      warning: enriched ? undefined : "No GITHUB_TOKEN set: repo activity and claim checks are skipped.",
    });
  } catch (err) {
    console.error("[api/issues] GitHub failed, serving sample data:", err);
    return NextResponse.json<IssuesResponse>({
      issues: sampleIssues(languages),
      source: "sample",
      enriched: true,
      warning: "GitHub is unavailable right now, so these are sample issues.",
    });
  }
}
