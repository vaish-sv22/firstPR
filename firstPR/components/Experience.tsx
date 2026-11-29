"use client";

import { useEffect, useState } from "react";
import flagsmith from "@flagsmith/flagsmith";
import { DEFAULT_LANGUAGES, EVENTS, VARIANT_QUIZ } from "@/lib/constants";
import { setupExperiment, track, type ExperimentSetup } from "@/lib/flagsmith-client";
import type { Preferences } from "@/lib/types";
import Quiz from "./Quiz";
import Feed from "./Feed";
import DebugPanel from "./DebugPanel";

/**
 * The experiment lives here.
 *   direct (control): issue feed straight away, visitor filters it themselves
 *   quiz (variant):   3-question quiz first, then a personalised feed
 */
export default function Experience() {
  const [setup, setSetup] = useState<ExperimentSetup | null>(null);
  const [prefs, setPrefs] = useState<Preferences | null>(null);
  const [debug, setDebug] = useState(false);

  useEffect(() => {
    setDebug(new URLSearchParams(window.location.search).get("debug") === "1");
    setupExperiment().then(setSetup);

    // Send anything still buffered when the tab is hidden or closed.
    const flush = () => {
      if (flagsmith.eventsEnabled) void flagsmith.flushEvents();
    };
    window.addEventListener("pagehide", flush);
    const onVis = () => document.visibilityState === "hidden" && flush();
    document.addEventListener("visibilitychange", onVis);
    return () => {
      window.removeEventListener("pagehide", flush);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  if (!setup) {
    return (
      <div className="space-y-3" aria-busy="true">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-24 animate-pulse rounded-xl bg-white/5" />
        ))}
      </div>
    );
  }

  const showQuiz = setup.variant === VARIANT_QUIZ && !prefs;

  return (
    <>
      {debug && <DebugPanel setup={setup} />}
      {showQuiz ? (
        <Quiz
          onDone={(p) => {
            track(EVENTS.QUIZ_COMPLETED, setup, { languages: p.languages.join(","), experience: p.experience, interest: p.interest });
            setPrefs(p);
          }}
        />
      ) : (
        <Feed
          setup={setup}
          initialPrefs={prefs ?? { languages: DEFAULT_LANGUAGES }}
          personalised={Boolean(prefs)}
          onRetakeQuiz={setup.variant === VARIANT_QUIZ ? () => setPrefs(null) : undefined}
        />
      )}
    </>
  );
}
