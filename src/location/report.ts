import { addBreadcrumb, captureMessage } from "@sentry/browser";
import type { LocationSource } from "./types";

const reported = new Set<string>();

/**
 * Tells Sentry a location source failed. Only the source and an error code
 * are sent, never coordinates or place names. Every failure leaves a
 * breadcrumb; each kind of failure is reported as a message at most once
 * per page load (and not at all in dev, where /api/geo doesn't exist).
 */
export function reportLocationFailure(source: LocationSource, code: string) {
  addBreadcrumb({
    category: "location",
    level: "info",
    message: `${source} location failed: ${code}`,
    data: { source, code },
  });

  const key = `${source}:${code}`;
  if (reported.has(key) || import.meta.env.DEV) return;
  reported.add(key);
  captureMessage(`Location failure: ${source} (${code})`, {
    level: "info",
    tags: { locationSource: source, locationError: code },
  });
}

/** For tests */
export const resetReportedFailures = () => reported.clear();
