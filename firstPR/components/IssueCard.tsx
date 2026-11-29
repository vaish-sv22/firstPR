import { LANGUAGES } from "@/lib/constants";
import type { ScoredIssue } from "@/lib/types";

function timeAgo(iso: string): string {
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
  if (days < 1) return "today";
  if (days === 1) return "1 day ago";
  if (days < 30) return `${days} days ago`;
  const months = Math.floor(days / 30);
  return months === 1 ? "1 month ago" : `${months} months ago`;
}

function scoreColor(score: number) {
  if (score >= 75) return "text-emerald-300 border-emerald-400/50 bg-emerald-400/10";
  if (score >= 55) return "text-lime-300 border-lime-400/40 bg-lime-400/10";
  return "text-amber-300 border-amber-400/40 bg-amber-400/10";
}

export default function IssueCard({ issue, onOpen }: { issue: ScoredIssue; onOpen: () => void }) {
  const lang = LANGUAGES.find((l) => l.key === issue.language)?.label ?? issue.language;
  const extraLabels = issue.labels.filter((l) => l.toLowerCase() !== "good first issue").slice(0, 3);

  return (
    <article className="flex gap-4 rounded-xl border border-white/10 bg-white/[0.03] p-4 transition hover:border-white/20 sm:p-5">
      <div
        className={`flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-xl border ${scoreColor(issue.score)}`}
        title="Beginner-Ready Score (0-100)"
      >
        <span className="text-lg font-bold leading-none">{issue.score}</span>
        <span className="mt-0.5 text-[9px] uppercase tracking-wide opacity-80">ready</span>
      </div>

      <div className="min-w-0 flex-1">
        <h3 className="font-semibold leading-snug">{issue.title}</h3>
        <p className="mt-1 truncate text-sm text-slate-400">
          <a href={issue.repoUrl} target="_blank" rel="noopener noreferrer" className="hover:text-slate-200">
            {issue.repo}
          </a>{" "}
          · {lang} · opened {timeAgo(issue.createdAt)} · {issue.comments} comment{issue.comments === 1 ? "" : "s"}
        </p>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {issue.reasons.map((r) => (
            <span key={r.key} className="rounded-md bg-emerald-400/10 px-2 py-0.5 text-xs text-emerald-300">
              ✓ {r.label}
            </span>
          ))}
          {extraLabels.map((l) => (
            <span key={l} className="rounded-md bg-white/5 px-2 py-0.5 text-xs text-slate-400">
              {l}
            </span>
          ))}
        </div>
      </div>

      <div className="flex shrink-0 items-center">
        <a
          href={issue.url}
          target="_blank"
          rel="noopener noreferrer"
          onClick={onOpen}
          className="rounded-lg bg-emerald-500 px-3 py-2 text-sm font-medium text-slate-950 transition hover:bg-emerald-400"
        >
          Open ↗
        </a>
      </div>
    </article>
  );
}
