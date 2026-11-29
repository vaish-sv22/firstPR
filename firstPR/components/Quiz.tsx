"use client";

import { useState } from "react";
import { LANGUAGES } from "@/lib/constants";
import type { Experience, Interest, LanguageKey, Preferences } from "@/lib/types";

const MAX_LANGS = 3;

export default function Quiz({ onDone }: { onDone: (p: Preferences) => void }) {
  const [step, setStep] = useState(0);
  const [languages, setLanguages] = useState<LanguageKey[]>([]);
  const [experience, setExperience] = useState<Experience | null>(null);

  const toggleLang = (k: LanguageKey) =>
    setLanguages((cur) => (cur.includes(k) ? cur.filter((x) => x !== k) : cur.length < MAX_LANGS ? [...cur, k] : cur));

  return (
    <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-6 sm:p-8">
      <div className="mb-6 flex items-center gap-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className={`h-1.5 flex-1 rounded-full ${i <= step ? "bg-emerald-400" : "bg-white/10"}`} />
        ))}
        <span className="text-xs text-slate-400">{step + 1}/3</span>
      </div>

      {step === 0 && (
        <>
          <h2 className="text-xl font-semibold">Which languages are you comfortable with?</h2>
          <p className="mt-1 text-sm text-slate-400">Pick up to {MAX_LANGS}.</p>
          <div className="mt-5 flex flex-wrap gap-2">
            {LANGUAGES.map((l) => {
              const on = languages.includes(l.key);
              return (
                <button
                  key={l.key}
                  type="button"
                  onClick={() => toggleLang(l.key)}
                  aria-pressed={on}
                  className={`rounded-full border px-4 py-2 text-sm transition ${
                    on ? "border-emerald-400 bg-emerald-400/15 text-emerald-300" : "border-white/15 hover:border-white/30"
                  }`}
                >
                  {l.label}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            disabled={languages.length === 0}
            onClick={() => setStep(1)}
            className="mt-8 rounded-lg bg-emerald-500 px-5 py-2.5 font-medium text-slate-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Next
          </button>
        </>
      )}

      {step === 1 && (
        <>
          <h2 className="text-xl font-semibold">Have you contributed to open source before?</h2>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {(
              [
                { v: "first", t: "Never: this would be my first", d: "We'll favour gentle starts like docs fixes." },
                { v: "few", t: "Yes, a few times", d: "We'll show the full range of beginner issues." },
              ] as { v: Experience; t: string; d: string }[]
            ).map((o) => (
              <button
                key={o.v}
                type="button"
                onClick={() => {
                  setExperience(o.v);
                  setStep(2);
                }}
                className="rounded-xl border border-white/15 p-4 text-left transition hover:border-emerald-400"
              >
                <div className="font-medium">{o.t}</div>
                <div className="mt-1 text-sm text-slate-400">{o.d}</div>
              </button>
            ))}
          </div>
        </>
      )}

      {step === 2 && (
        <>
          <h2 className="text-xl font-semibold">What kind of task sounds fun?</h2>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {(
              [
                { v: "docs", t: "📝 Docs & typos" },
                { v: "bugs", t: "🐛 Fixing bugs" },
                { v: "features", t: "✨ Small features" },
                { v: "any", t: "🎲 Surprise me" },
              ] as { v: Interest; t: string }[]
            ).map((o) => (
              <button
                key={o.v}
                type="button"
                onClick={() => onDone({ languages, experience: experience ?? "first", interest: o.v })}
                className="rounded-xl border border-white/15 p-4 text-left font-medium transition hover:border-emerald-400"
              >
                {o.t}
              </button>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
