import type { FetchErrorReason } from "@/types";
import posthog from "posthog-js";

import type { StatusFilter } from "@/lib/categories";

/**
 * Track when stars are successfully fetched.
 * Only captures the count, never the username (privacy).
 */
export function trackStarsFetched(count: number, isPartial: boolean) {
  posthog.capture("stars_fetched", { count, is_partial: isPartial });
}

/** Track when a fetch returns no results because of an error. */
export function trackFetchFailed(reason: FetchErrorReason) {
  posthog.capture("fetch_failed", { reason });
}

/** Track when the user is asked for a token. The total is unknown if the first request failed. */
export function trackTokenPrompted(estimatedTotal?: number) {
  posthog.capture("token_prompted", { estimated_total: estimatedTotal });
}

export function trackDemoLoaded() {
  posthog.capture("demo_loaded");
}

export function trackCategorySelected(category: string) {
  posthog.capture("category_selected", { category });
}

export function trackStatusFiltered(status: StatusFilter) {
  posthog.capture("status_filtered", { status });
}

/** Never captures which repo was moved (privacy). */
export function trackRepoMoved(targetCategory: string) {
  posthog.capture("repo_moved", { target_category: targetCategory });
}

/** Never captures the search text (privacy). */
export function trackSearchUsed() {
  posthog.capture("search_used");
}

/**
 * Track when user clicks export.
 * Captures the format chosen (md, json, csv).
 */
export function trackExportClicked(format: "md" | "json" | "csv") {
  posthog.capture("export_clicked", { format });
}
