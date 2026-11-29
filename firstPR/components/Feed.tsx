"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { EVENTS, LANGUAGES } from "@/lib/constants";
import { track, type ExperimentSetup } from "@/lib/flagsmith-client";
import { rankForPreferences } from "@/lib/score";
import type { IssuesResponse, LanguageKey, Preferences, ScoredIssue } from "@/lib/types";
import IssueCard from "./IssueCard";

const MAX_LANGS = 3;

interface Props {
  setup: ExperimentSetup;
  initialPrefs: Preferences;
  personalised: boolean;
  onRetakeQuiz?: () => void;
}

export default function Feed({ setup, initialPrefs, personalised, onRetakeQuiz }: Props) {
  const [languages, setLanguages] = useState<LanguageKey[]>(initialPrefs.languages);
  const [data, setData] = useState<IssuesResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const viewedSent = useRef(false);

  useEffect(() => {
    let cancelled = false;
    setData(null);
    setError(null);
    fetch(`/api/issues?lang=${languages.join(",")}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((d: IssuesResponse) => {
        if (cancelled) return;
        setData(d);
        // Guardrail metric: the visitor actually reached a loaded feed. Once per visit.
        if (!viewedSent.current) {
          viewedSent.current = true;
          track(EVENTS.FEED_VIEWED, setup, { count: d.issues.length });
        }
      })
      .catch((e: Error) => !cancelled && setError(e.message));
    return () => {
      cancelled = true;
    };
  }, [languages, setup]);

  const issues: ScoredIssue[] = useMemo(() => {
    if (!data) return [];
    return personalised ? rankForPreferences(data.issues, { ...initialPrefs, languages }) : data.issues;
  }, [data, personalised, initialPrefs, languages]);

  const toggle = (k: LanguageKey) =>
    setLanguages((cur) => {
      if (cur.includes(k)) return cur.length > 1 ? cur.filter((x) => x !== k) : cur;
      return cur.length < MAX_LANGS ? [...cur, k] : cur;
    });

  const onOpen = (issue: ScoredIssue, rank: number) =>
    // Primary metric. The link opens in a new tab, so this page stays alive to flush the event.
    track(EVENTS.ISSUE_OPENED, setup, { repo: issue.repo, score: issue.score, rank, language: issue.language });

  return (
    <section>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Languages (pick up to 3)">
          {LANGUAGES.map((l) => {
            const on = languages.includes(l.key);
            return (
              <button
                key={l.key}
                type="button"
                onClick={() => toggle(l.key)}
                aria-pressed={on}
                className={`rounded-full border px-3 py-1 text-sm transition ${
                  on ? "border-emerald-400 bg-emerald-400/15 text-emerald-300" : "border-white/15 text-slate-300 hover:border-white/30"
                }`}
              >
                {l.label}
              </button>
            );
          })}
        </div>
        {onRetakeQuiz && (
          <button type="button" onClick={onRetakeQuiz} className="text-sm text-slate-400 underline-offset-4 hover:underline">
            Retake quiz
          </button>
        )}
      </div>

      {personalised && (
        <p className="mb-4 rounded-lg border border-emerald-400/20 bg-emerald-400/5 px-4 py-2 text-sm text-emerald-200">
          ✨ Sorted for you, based on your answers.
        </p>
      )}
      {data?.warning && (
        <p className="mb-4 rounded-lg border border-amber-400/20 bg-amber-400/5 px-4 py-2 text-sm text-amber-200">{data.warning}</p>
      )}

      {error && (
        <p className="rounded-lg border border-red-400/30 bg-red-400/10 p-4 text-sm text-red-200">
          Couldn&apos;t load issues ({error}). Please refresh.
        </p>
      )}

      {!data && !error && (
        <div className="space-y-3" aria-busy="true">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-xl bg-white/5" />
          ))}
        </div>
      )}

      {data && issues.length === 0 && (
        <p className="rounded-lg border border-white/10 p-6 text-center text-slate-400">
          No beginner-ready issues right now for these languages. Try adding another one.
        </p>
      )}

      <ul className="space-y-3">
        {issues.map((issue, idx) => (
          <li key={issue.id}>
            <IssueCard issue={issue} onOpen={() => onOpen(issue, idx + 1)} />
          </li>
        ))}
      </ul>
    </section>
  );
}
