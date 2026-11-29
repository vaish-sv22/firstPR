// Run with: npm test   (uses Node's built-in TypeScript type stripping)
import assert from "node:assert/strict";
import { commentClaimsIssue, rankForPreferences, scoreIssue } from "../lib/score.ts";
import type { ScoredIssue } from "../lib/types.ts";

const NOW = Date.parse("2026-11-27T00:00:00Z");
const daysAgo = (d: number) => new Date(NOW - d * 86_400_000).toISOString();

// Perfect issue: unclaimed, active repo, new, no comments, contributing guide
let r = scoreIssue({ comments: 0, createdAt: daysAgo(2), labels: [], claimed: false, repoPushedAt: daysAgo(1), hasContributing: true }, NOW);
assert.equal(r.score, 100);

// Claimed issue scores 0 and is hidden
r = scoreIssue({ comments: 2, createdAt: daysAgo(2), labels: [], claimed: true, repoPushedAt: daysAgo(1), hasContributing: true }, NOW);
assert.equal(r.score, 0);

// Stale issue in a dead repo with discussion: only "unclaimed" points
r = scoreIssue({ comments: 8, createdAt: daysAgo(400), labels: [], claimed: false, repoPushedAt: daysAgo(300), hasContributing: false }, NOW);
assert.equal(r.score, 30);

// Unknown repo data (no token) still scores issue-level signals
r = scoreIssue({ comments: 1, createdAt: daysAgo(30), labels: [], claimed: false, repoPushedAt: null, hasContributing: null }, NOW);
assert.equal(r.score, 30 + 10 + 10);

// Claim detection
for (const yes of ["Hi! Can I work on this?", "I'd like to work on this issue", "please assign this to me", "I'm working on it", "I'll take this one"]) {
  assert.ok(commentClaimsIssue(yes), `should detect claim: ${yes}`);
}
for (const no of ["This is still broken on v2", "Thanks for reporting!", "Is this a duplicate of #12?"]) {
  assert.ok(!commentClaimsIssue(no), `false positive: ${no}`);
}

// Personalisation reorders but never changes scores
const mk = (id: number, score: number, labels: string[], comments = 1): ScoredIssue => ({
  id, title: `#${id}`, url: "", repo: "a/b", repoUrl: "", language: "python", labels, comments, createdAt: daysAgo(1), score, reasons: [],
});
const list = [mk(1, 80, ["bug"]), mk(2, 75, ["documentation"])];
const ranked = rankForPreferences(list, { languages: ["python"], experience: "first", interest: "docs" });
assert.deepEqual(ranked.map((i) => i.id), [2, 1]);
assert.deepEqual(ranked.map((i) => i.score), [75, 80]);
assert.deepEqual(rankForPreferences(list, { languages: ["python"], interest: "any" }).map((i) => i.id), [1, 2]);

console.log("✓ all scoring tests passed");
