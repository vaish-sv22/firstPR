import type { LanguageKey } from "./types";

/**
 * Experiment wiring. These strings must match the Flagsmith dashboard EXACTLY
 * (event names are case-sensitive and unmatched events are silently ignored).
 * scripts/simulate.mjs repeats them; keep both in sync.
 */
export const EXPERIMENT_FLAG = "onboarding_flow";

/** Flag values. The flag's default value ("direct") is the control. */
export const VARIANT_DIRECT = "direct";
export const VARIANT_QUIZ = "quiz";
export type Variant = typeof VARIANT_DIRECT | typeof VARIANT_QUIZ;

export const EVENTS = {
  /** Primary metric: visitor clicked through to an issue on GitHub. */
  ISSUE_OPENED: "issue_opened",
  /** Guardrail metric: visitor reached the issue feed. Catches quiz drop-off. */
  FEED_VIEWED: "feed_viewed",
  /** Informational: quiz variant only. */
  QUIZ_COMPLETED: "quiz_completed",
} as const;

export const LANGUAGES: { key: LanguageKey; label: string; github: string }[] = [
  { key: "javascript", label: "JavaScript", github: "JavaScript" },
  { key: "typescript", label: "TypeScript", github: "TypeScript" },
  { key: "python", label: "Python", github: "Python" },
  { key: "java", label: "Java", github: "Java" },
  { key: "go", label: "Go", github: "Go" },
  { key: "rust", label: "Rust", github: "Rust" },
  { key: "cpp", label: "C++", github: "C++" },
  { key: "html", label: "HTML/CSS", github: "HTML" },
];

export const DEFAULT_LANGUAGES: LanguageKey[] = ["javascript", "python", "typescript"];

export function isLanguageKey(v: string): v is LanguageKey {
  return LANGUAGES.some((l) => l.key === v);
}
