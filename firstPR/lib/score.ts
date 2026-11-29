import type { IssueSignals, Preferences, ScoreReason, ScoredIssue } from "./types";

/**
 * Beginner-Ready Score (0-100).
 *
 * The GitHub search query already removes issues that are closed, assigned,
 * linked to a PR, in archived repos, or have more than 10 comments.
 * This score ranks what is left:
 *
 *   Unclaimed  30  nobody commented "I'll take this"
 *   Active     25  repo had commits recently (maintainers around to review)
 *   Fresh      15  issue opened recently
 *   Quiet      15  few comments, so little competition
 *   Welcoming  15  repo has a CONTRIBUTING guide
 */
export const MIN_SCORE_TO_SHOW = 40;

const DAY = 24 * 60 * 60 * 1000;

function daysSince(iso: string | null, now: number): number {
  if (!iso) return Number.POSITIVE_INFINITY;
  return (now - new Date(iso).getTime()) / DAY;
}

export function scoreIssue(s: IssueSignals, now: number = Date.now()): { score: number; reasons: ScoreReason[] } {
  if (s.claimed) return { score: 0, reasons: [] };

  const reasons: ScoreReason[] = [{ key: "unclaimed", label: "Unclaimed", points: 30 }];

  const pushedDays = daysSince(s.repoPushedAt, now);
  if (pushedDays <= 14) reasons.push({ key: "active", label: "Active this fortnight", points: 25 });
  else if (pushedDays <= 30) reasons.push({ key: "active", label: "Active this month", points: 18 });
  else if (pushedDays <= 90) reasons.push({ key: "active", label: "Active this quarter", points: 8 });

  const ageDays = daysSince(s.createdAt, now);
  if (ageDays <= 14) reasons.push({ key: "fresh", label: "New issue", points: 15 });
  else if (ageDays <= 60) reasons.push({ key: "fresh", label: "Recent issue", points: 10 });
  else if (ageDays <= 180) reasons.push({ key: "fresh", label: "Under 6 months old", points: 5 });

  if (s.comments === 0) reasons.push({ key: "quiet", label: "No comments yet", points: 15 });
  else if (s.comments <= 2) reasons.push({ key: "quiet", label: "Low competition", points: 10 });
  else if (s.comments <= 5) reasons.push({ key: "quiet", label: "Some discussion", points: 5 });

  if (s.hasContributing) reasons.push({ key: "welcoming", label: "Has contributing guide", points: 15 });

  const score = Math.min(100, reasons.reduce((sum, r) => sum + r.points, 0));
  return { score, reasons };
}

/** Phrases people use to claim an issue in a comment. */
const CLAIM_PATTERN =
  /\b(i('d| would)? (like|love|want) to (work on|take|pick)|can i (work on|take|pick)|could i (work on|take)|i('ll| will) (take|work on|pick)|please assign|assign (this |it )?(to )?me|i('m| am) (currently )?working on (this|it)|working on (this|it) now|may i work on)\b/i;

export function commentClaimsIssue(body: string): boolean {
  return CLAIM_PATTERN.test(body);
}

const LABEL_HINTS: Record<string, RegExp> = {
  docs: /doc|readme|typo|writing/i,
  bugs: /bug|fix|defect|error/i,
  features: /feature|enhancement|improvement/i,
};

/**
 * Personalised ranking used after the quiz. The Beginner-Ready Score stays
 * the same for everyone; preferences only change the ORDER.
 */
export function rankForPreferences(issues: ScoredIssue[], prefs: Preferences): ScoredIssue[] {
  const bonus = (i: ScoredIssue): number => {
    let b = 0;
    const labels = i.labels.join(" ");
    if (prefs.interest && prefs.interest !== "any" && LABEL_HINTS[prefs.interest].test(labels)) b += 15;
    if (prefs.experience === "first") {
      if (LABEL_HINTS.docs.test(labels)) b += 8; // docs fixes are the gentlest first PR
      if (i.comments === 0) b += 5;
    }
    return b;
  };
  return [...issues].sort((a, b) => b.score + bonus(b) - (a.score + bonus(a)));
}
