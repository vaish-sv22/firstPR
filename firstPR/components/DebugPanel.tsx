"use client";

import type { ExperimentSetup } from "@/lib/flagsmith-client";
import { EXPERIMENT_FLAG } from "@/lib/constants";

/** Shown with ?debug=1. Useful in the demo video to show bucketing live. */
export default function DebugPanel({ setup }: { setup: ExperimentSetup }) {
  return (
    <div className="mb-6 rounded-xl border border-sky-400/30 bg-sky-400/5 p-4 font-mono text-xs text-sky-200">
      <div className="mb-2 font-semibold text-sky-300">🧪 Experiment debug</div>
      <div>flag: {EXPERIMENT_FLAG}</div>
      <div>variant: {setup.variant}</div>
      <div>identity: {setup.uid}</div>
      <div>in experiment: {String(setup.inExperiment)}</div>
      <div>events sent to Flagsmith: {setup.tracking ? "yes" : "no"}</div>
      <div>why: {setup.reason}</div>
      <div className="mt-2 text-sky-300/70">Tip: add &amp;reset=1 to become a new visitor.</div>
    </div>
  );
}
