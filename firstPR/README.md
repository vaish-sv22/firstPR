# FirstPR 🟢

**GitHub shows you every "good first issue". FirstPR shows you the ones you can actually get merged.**

Built for **Toggle Wars: The Flagsmith Experimentation Hackathon** (WeMakeDevs × Flagsmith, 26–29 Nov 2026) · **Track 01: Test Something Real**

| | |
|---|---|
| 🌐 **Live app** | [add your Vercel link] |
| 🎬 **Demo video** | [add your YouTube link] |
| 🧪 **Experiment** | `onboarding_flow`: quiz first vs issue list first |
| 📊 **Result** | Quiz **+29.2% lift** on `issue_opened` (24.6% → 31.8%), >99% chance to be best |

## FirstPR issue feed

---

## The problem

Beginners who want to contribute to open source search for `label:"good first issue"` and get thousands of results. Many of them are traps:

- **Already claimed:** someone commented "can I work on this?" weeks ago
- **Already solved:** a pull request is already linked
- **Crowded:** ten people are discussing it
- **Abandoned:** the repo hasn't had a commit in months, so nobody will review your PR

Beginners lose hours on these, and many give up before their first pull request.

## What FirstPR does

FirstPR pulls beginner issues live from the GitHub API, **hides the traps**, and gives every remaining issue a **Beginner-Ready Score (0–100)** with the reasons shown on the card. One click opens the issue on GitHub.

**Filtered out by the search query:** closed, assigned, linked to a PR, archived repo, more than 10 comments.

**Scored:**

| Signal | Points | How we check it |
|---|---|---|
| Unclaimed | 30 | No comment like "can I work on this?" or "I'll take this" (claimed issues are hidden) |
| Active repo | up to 25 | Last commit within 14 / 30 / 90 days |
| Fresh issue | up to 15 | Opened within 14 / 60 / 180 days |
| Quiet | up to 15 | 0 / ≤2 / ≤5 comments |
| Welcoming | 15 | Repo has a CONTRIBUTING guide |

Issues under 40 are hidden. The scoring logic has unit tests (`npm test`).

---

## The experiment

We had a real product question we couldn't answer by opinion:

> **Should beginners answer a short skills quiz first, or see issues straight away?**
> A quiz personalises the list, but every extra step loses people.

| | |
|---|---|
| **Flag** | `onboarding_flow` (multivariate) |
| **Control: `direct`** | The issue feed loads immediately; visitors filter by language themselves |
| **Variant: `quiz`** | 3 questions (languages, experience, task types, multi-select), then a personalised feed |
| **Hypothesis** | Showing beginners a 3-question skills quiz before the issue feed will increase the share of visitors who open an issue (`issue_opened`) by about 6 percentage points compared with showing the feed directly, measured over 2 days. |
| **Primary metric** | `issue_opened`: Occurrence, higher is better. The visitor clicked through to an issue on GitHub. It fires in the first minute of a visit, which suits a 4-day hackathon. |
| **Guardrail metric** | `feed_viewed`: Occurrence. The visitor reached the loaded feed; this catches people the quiz drives away. |
| **Informational** | `quiz_completed` (quiz variant only) |
| **Rollout and split** | 100% of identities, 50 / 50 |
| **Environment** | Flagsmith Cloud, Development environment, managed Flagsmith warehouse |

### How Flagsmith is used

```mermaid
flowchart LR
  V[Visitor] -->|anonymous id in localStorage| SDK[Flagsmith JS SDK]
  SDK -->|getExperimentFlag onboarding_flow| F{Variant}
  F -->|direct| D[Issue feed]
  F -->|quiz| Q[3-question quiz] --> D
  D -->|feed_viewed| E[(Flagsmith warehouse)]
  D -->|click Open| G[Issue on GitHub]
  G -.->|issue_opened| E
  SDK -->|$flag_exposure| E
  E --> R[Flagsmith results: lift, credible interval, win probability]
```

- **Bucketing:** each visitor gets a stable anonymous id (`web_…`) and is identified to Flagsmith, so they always see the same version.
- **Exposure:** `flagsmith.getExperimentFlag('onboarding_flow')` reads the variant **and** records the exposure at the moment the visitor sees it (`lib/flagsmith-client.ts`).
- **Conversions:** `flagsmith.trackEvent('issue_opened')` and `trackEvent('feed_viewed')`, flushed immediately and again when the tab is hidden, so a click right before leaving isn't lost.
- **Rollout:** the winner is rolled out with **the same flag** by ending the experiment in Flagsmith. No redeploy.
- **Safe demo mode:** `?variant=quiz` forces a version for screenshots and recordings with **events off**, so the demo never pollutes the data.

---

## Results

![Flagsmith experiment results](assets/flagsmith-results1.png)
![Flagsmith analysis table](assets/flagsmith-analysis.png)

**As of 28 Nov 2026, 23:28 IST (Flagsmith results computed 17:58 UTC):**

| | Control: `direct` | Variant: `quiz` |
|---|---|---|
| Identities enrolled | 773 | 759 |
| Opened an issue | 190 (**24.6%**) | 241 (**31.8%**) |
| Lift vs control | baseline | **+29.2%** (+7.2 percentage points) |
| 95% credible interval | | **[8.3%, 50.1%]**, clear of zero |
| Win probability | < 1% | **> 99%** |

- **Split health:** 773 vs 759 is a clean 50/50; Flagsmith showed **no sample ratio mismatch** warning.
- **Hypothesis:** we predicted about +6 points; the result was **+7.2 points**.
- **Guardrail (from our traffic log):** about 93% of `direct` visitors reached the feed, against about 80% of `quiz` visitors. **The quiz loses some people up front, but the ones who finish open more issues**, and the net effect is positive.

### Pipeline check: Flagsmith recorded exactly what we sent

| | Sent by our simulator | Recorded by Flagsmith | Difference |
|---|---|---|---|
| `direct` visitors | 758 | 773 | +15 |
| `quiz` visitors | 742 | 759 | +17 |
| `direct` conversions | ~188 | 190 | +2 |
| `quiz` conversions | ~235 | 241 | +6 |

The small extra counts are our real and local test visits (`web_` identities). Every simulated exposure and conversion arrived, so the instrumentation works end to end.

### Honesty about traffic

- About **1,500 of the 1,532** visitors were **simulated** with `scripts/simulate.mjs` (identities start with `sim_`). The rest were real or local visits (`web_`).
- The simulator's behaviour rates are **assumptions we chose**, written at the top of that script:

  | | reaches feed | opens an issue (after feed) |
  |---|---|---|
  | direct | 93% | 30% |
  | quiz | 80% (finishes quiz) | 42% |

- So this run proves that **the flag, the events, the warehouse and Flagsmith's analysis all work together**, and that Flagsmith correctly detects a real difference of this size. It does **not** prove that real beginners prefer the quiz: that needs the real-traffic run below.
- We changed the quiz to multi-select at about 20:20 IST on 28 Nov, shortly after launch. Simulated visitors don't use the UI, so they weren't affected.

**Real visitors:** [add the number of `web_` identities from Flagsmith → Identities]

### Decision

**[Fill in when you end the experiment]** Rolled out `quiz` to 100% of visitors by ending the experiment in Flagsmith and choosing `quiz`, on [date, time IST].

### What we'd test next

1. **A 2-question quiz.** Does a shorter quiz keep the lift while losing fewer people at the start?
2. **A real-traffic rerun** in a separate Production environment, so real and simulated data never mix.
3. **Score explanations on hover.** Does showing *why* an issue scored 92 increase clicks?

---

## Run it yourself

### 1. Install
```bash
git clone [your repo url] && cd firstpr
npm install
cp .env.example .env.local
npm run dev            # http://localhost:3000
```
Without keys the app still works: everyone gets the control version and no events are sent.

### 2. Environment variables (`.env.local`)

| Variable | Where it comes from |
|---|---|
| `NEXT_PUBLIC_FLAGSMITH_ENVIRONMENT_ID` | Flagsmith → SDK Keys → Client-side Environment Key (safe in the browser) |
| `GITHUB_TOKEN` | GitHub fine-grained token, public repositories read-only. Server-side only. Raises the limit from 60 to 5,000 requests/hour. |
| `FLAGSMITH_SERVER_KEY` | Flagsmith → SDK Keys → Server-side key. Only for the simulator, never deployed. |
| `NEXT_PUBLIC_FLAGSMITH_API_URL` | Only if you self-host Flagsmith |
| `USE_SAMPLE_DATA` | `1` serves bundled sample issues with no GitHub calls |

### 3. Set up Flagsmith (in this order)
1. **Warehouse:** Environment Settings → Warehouse → Flagsmith → Enable → Send your first event. Wait for **Connected**.
2. **Flag:** Features → Create Feature → `onboarding_flow`, enabled, value `direct`, then Create A/B/n Test → variation `quiz` (key `quiz`).
3. **Metrics:** `issue_opened` and `feed_viewed` (Occurrence, higher is better), `quiz_completed` (informational).
4. **Experiment:** Experiments → Create Experiment → `onboarding_flow`, 100% rollout, split evenly, primary metric `issue_opened`, should increase.

### 4. Check, simulate, analyse
```bash
node --env-file=.env.local scripts/check.mjs   # tests one visitor end to end
npm run simulate -- --dry-run                   # no network
npm run simulate -- --users 500                 # real Flagsmith pipeline, sim_ identities
npm test                                        # scoring unit tests
```
Then open the experiment in Flagsmith and click **Refresh** in the Results section.

### Demo URL options
| URL | What it does |
|---|---|
| `?debug=1` | Shows the variant, identity and enrolment |
| `?reset=1` | Become a brand-new visitor |
| `?variant=quiz` / `?variant=direct` | Force a version, **events off** |

---

## Project structure
```
app/page.tsx                Landing page
app/api/issues/route.ts     GET /api/issues?lang=python,go (cached 15 min, falls back to sample data)
components/Experience.tsx   Reads the flag and picks quiz or direct
components/Quiz.tsx         3-question multi-select quiz (variant)
components/Feed.tsx         Issue feed, feed_viewed and issue_opened events
components/IssueCard.tsx    One issue with its score and reasons
lib/flagsmith-client.ts     Flagsmith init, identity, exposure, events
lib/github.ts               GitHub search, repo activity and claim checks
lib/score.ts                Beginner-Ready Score, claim detection, personal ranking
lib/constants.ts            Flag name, variants, event names
scripts/simulate.mjs        Traffic simulator (Flagsmith Node SDK)
scripts/check.mjs           One-visitor diagnostic
scripts/test-score.ts       Scoring unit tests
```


## Live Link
https://firstpr-swart.vercel.app/


## Built with
Next.js 16 · React 19 · Tailwind CSS 4 · Flagsmith Experimentation (`@flagsmith/flagsmith` 12.6, `@flagsmith/nodejs` 9.5) · GitHub REST API · Vercel

## License
MIT
