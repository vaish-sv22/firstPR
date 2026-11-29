#!/usr/bin/env node
/**
 * FirstPR traffic simulator.
 *
 * Creates simulated visitors that go through the REAL Flagsmith pipeline:
 *   1. getExperimentFlag()  -> Flagsmith buckets the visitor and records the exposure
 *   2. trackEvent(...)      -> conversion events, using the behaviour model below
 *
 * The hackathon allows simulated traffic, but BE HONEST in your README and demo:
 * every simulated identity starts with "sim_", and the behaviour rates below are
 * ASSUMPTIONS that you chose. Real visitors use "web_" identities.
 *
 * Usage:
 *   npm run simulate                       # 2000 visitors (about 1000 per variant)
 *   npm run simulate -- --users 200        # custom count
 *   npm run simulate -- --dry-run          # no network, just shows what would happen
 *
 * Needs FLAGSMITH_SERVER_KEY in .env.local (Environment Settings > Keys > Server-side key).
 */
import { randomUUID } from "node:crypto";
import { parseArgs } from "node:util";

// Keep in sync with lib/constants.ts
const FLAG = "onboarding_flow";
const EVENTS = { ISSUE_OPENED: "issue_opened", FEED_VIEWED: "feed_viewed", QUIZ_COMPLETED: "quiz_completed" };

/**
 * Behaviour model (ASSUMPTIONS, edit these and disclose them).
 * Story we're simulating: the quiz loses some people up front (friction),
 * but the people who finish it see better-matched issues and open them more.
 */
const MODEL = {
  direct: { reachFeed: 0.93, openIssue: 0.3 },
  quiz: { finishQuiz: 0.8, openIssue: 0.42 },
};

const { values } = parseArgs({
  options: {
    users: { type: "string", default: "2000" },
    concurrency: { type: "string", default: "8" },
    "dry-run": { type: "boolean", default: false },
  },
});
const USERS = Number(values.users);
const CONCURRENCY = Number(values.concurrency);
const DRY = values["dry-run"];

const chance = (p) => Math.random() < p;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function behave(variant) {
  const events = [];
  if (variant === "quiz") {
    if (!chance(MODEL.quiz.finishQuiz)) return events; // dropped during the quiz
    events.push(EVENTS.QUIZ_COMPLETED, EVENTS.FEED_VIEWED);
    if (chance(MODEL.quiz.openIssue)) events.push(EVENTS.ISSUE_OPENED);
  } else {
    if (!chance(MODEL.direct.reachFeed)) return events; // bounced before the feed loaded
    events.push(EVENTS.FEED_VIEWED);
    if (chance(MODEL.direct.openIssue)) events.push(EVENTS.ISSUE_OPENED);
  }
  return events;
}

async function main() {
  const tally = { direct: { users: 0, feed: 0, opened: 0 }, quiz: { users: 0, feed: 0, opened: 0 }, notEnrolled: 0, errors: 0 };

  let flagsmith = null;
  if (!DRY) {
    const key = process.env.FLAGSMITH_SERVER_KEY;
    if (!key) {
      console.error("Missing FLAGSMITH_SERVER_KEY in .env.local (or run with --dry-run).");
      process.exit(1);
    }
    const { Flagsmith } = await import("@flagsmith/nodejs");
    flagsmith = new Flagsmith({
      environmentKey: key,
      enableEvents: true,
      ...(process.env.NEXT_PUBLIC_FLAGSMITH_API_URL ? { apiUrl: process.env.NEXT_PUBLIC_FLAGSMITH_API_URL } : {}),
    });
  }

  console.log(`Simulating ${USERS} visitors${DRY ? " (dry run, nothing sent)" : ""}...`);

  let done = 0;
  async function visitor() {
    const id = `sim_${randomUUID()}`;
    try {
      let variant;
      if (DRY) {
        variant = Math.random() < 0.5 ? "direct" : "quiz";
      } else {
        const flag = await flagsmith.getExperimentFlag(FLAG, id); // records the exposure
        if (!flag.experiment?.inExperiment) {
          tally.notEnrolled++;
          return;
        }
        variant = flag.value === "quiz" ? "quiz" : "direct";
      }
      const t = tally[variant];
      t.users++;
      for (const ev of behave(variant)) {
        if (ev === EVENTS.FEED_VIEWED) t.feed++;
        if (ev === EVENTS.ISSUE_OPENED) t.opened++;
        if (!DRY) flagsmith.trackEvent(ev, { identifier: id });
      }
    } catch (err) {
      tally.errors++;
      if (tally.errors <= 3) console.error(`  error for ${id}:`, err.message ?? err);
    } finally {
      done++;
      if (done % 50 === 0) console.log(`  ${done}/${USERS}`);
    }
  }

  // Run in small batches with pauses so the traffic looks spread out, not a burst.
  for (let i = 0; i < USERS; i += CONCURRENCY) {
    const batch = Math.min(CONCURRENCY, USERS - i);
    await Promise.all(Array.from({ length: batch }, visitor));
    if (!DRY) {
      await flagsmith.flushEvents();
      await sleep(250);
    }
  }
  if (!DRY) await flagsmith.close(15_000);

  const pct = (a, b) => (b ? `${((a / b) * 100).toFixed(1)}%` : "n/a");
  console.log("\nSimulated (what we SENT, the real analysis is in the Flagsmith dashboard):");
  console.table({
    direct: { visitors: tally.direct.users, reached_feed: pct(tally.direct.feed, tally.direct.users), opened_issue: pct(tally.direct.opened, tally.direct.users) },
    quiz: { visitors: tally.quiz.users, reached_feed: pct(tally.quiz.feed, tally.quiz.users), opened_issue: pct(tally.quiz.opened, tally.quiz.users) },
  });
  if (tally.notEnrolled) console.log(`${tally.notEnrolled} visitors were not enrolled (is the experiment running at 100% rollout?)`);
  if (tally.errors) console.log(`${tally.errors} errors (check the key and that the flag exists).`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
