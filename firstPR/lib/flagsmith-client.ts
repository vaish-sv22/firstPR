"use client";

import flagsmith from "@flagsmith/flagsmith";
import { EXPERIMENT_FLAG, VARIANT_DIRECT, VARIANT_QUIZ, type Variant } from "./constants";

export interface ExperimentSetup {
  variant: Variant;
  /** True only when events are really being sent to Flagsmith. */
  tracking: boolean;
  /** Anonymous visitor ID, also used as the Flagsmith identity. */
  uid: string;
  /** Human-readable explanation, shown in the ?debug=1 panel. */
  reason: string;
  inExperiment: boolean;
}

const UID_KEY = "firstpr_uid";

/** Anonymous, stable per browser. Flagsmith buckets deterministically on this ID. */
function getUid(reset: boolean): string {
  try {
    let uid = reset ? null : localStorage.getItem(UID_KEY);
    if (!uid) {
      uid = `web_${crypto.randomUUID()}`;
      localStorage.setItem(UID_KEY, uid);
    }
    return uid;
  } catch {
    // Storage blocked (private mode etc.): still works, just not stable across visits.
    return `web_${crypto.randomUUID()}`;
  }
}

function asVariant(v: unknown): Variant {
  return v === VARIANT_QUIZ ? VARIANT_QUIZ : VARIANT_DIRECT;
}

let setupPromise: Promise<ExperimentSetup> | null = null;

/**
 * Initialise Flagsmith once, identify the visitor and read the experiment flag.
 *
 * URL options (handy for the demo video, never counted in the experiment):
 *   ?variant=quiz | ?variant=direct  force a version, events OFF
 *   ?reset=1                         become a brand-new visitor
 *   ?debug=1                         show the experiment debug panel
 */
export function setupExperiment(): Promise<ExperimentSetup> {
  if (setupPromise) return setupPromise;
  setupPromise = (async (): Promise<ExperimentSetup> => {
    const params = new URLSearchParams(window.location.search);
    const uid = getUid(params.get("reset") === "1");

    const forced = params.get("variant");
    if (forced === VARIANT_QUIZ || forced === VARIANT_DIRECT) {
      return { variant: forced, tracking: false, uid, inExperiment: false, reason: `Forced by ?variant=${forced} (events OFF)` };
    }

    const environmentID = process.env.NEXT_PUBLIC_FLAGSMITH_ENVIRONMENT_ID;
    if (!environmentID) {
      return { variant: VARIANT_DIRECT, tracking: false, uid, inExperiment: false, reason: "NEXT_PUBLIC_FLAGSMITH_ENVIRONMENT_ID not set" };
    }

    try {
      await flagsmith.init({
        environmentID,
        api: process.env.NEXT_PUBLIC_FLAGSMITH_API_URL || undefined,
        identity: uid,
        enableEvents: true,
        cacheFlags: false, // always get the server's experiment assignment
        enableLogs: params.get("debug") === "1",
      });

      // getExperimentFlag reads the value AND records the exposure event.
      // We call it right before rendering the variant, i.e. where the user sees it.
      const flag = flagsmith.getExperimentFlag(EXPERIMENT_FLAG);
      const inExperiment = Boolean(flag?.experiment?.inExperiment);
      return {
        variant: asVariant(flag?.value),
        tracking: true,
        uid,
        inExperiment,
        reason: flag
          ? `Flag value "${String(flag.value)}"${inExperiment ? ` (in experiment "${flag.experiment?.name}")` : " (not enrolled in a running experiment)"}`
          : `Flag "${EXPERIMENT_FLAG}" not found`,
      };
    } catch (err) {
      console.error("[flagsmith] init failed, falling back to control:", err);
      return { variant: VARIANT_DIRECT, tracking: false, uid, inExperiment: false, reason: "Flagsmith init failed" };
    }
  })();
  return setupPromise;
}

/** Send a conversion event. No-op when tracking is off (forced variant / no key). */
export function track(event: string, setup: ExperimentSetup | null, metadata?: Record<string, unknown>) {
  if (!setup?.tracking) return;
  try {
    flagsmith.trackEvent(event, metadata ? { metadata } : undefined);
    // Events are buffered (~10s). Flush now so a click right before leaving isn't lost.
    void flagsmith.flushEvents();
  } catch (err) {
    console.error(`[flagsmith] trackEvent(${event}) failed:`, err);
  }
}
