import type { SupabaseClient } from "@supabase/supabase-js";

export type ApiRateLimitAction = "assistant" | "job_search";

const RATE_LIMITS: Record<ApiRateLimitAction, { limit: number; windowSeconds: number }> = {
  assistant: { limit: 12, windowSeconds: 60 },
  job_search: { limit: 10, windowSeconds: 60 },
};

/** Consume an atomic, database-backed per-user request bucket. Fail closed on DB errors. */
export async function consumeApiRateLimit(
  supabase: SupabaseClient,
  action: ApiRateLimitAction,
): Promise<boolean> {
  const config = RATE_LIMITS[action];
  const { data, error } = await supabase.rpc("consume_api_rate_limit", {
    p_action: action,
    p_limit: config.limit,
    p_window_seconds: config.windowSeconds,
  });
  if (error) throw new Error("API rate limit service is unavailable.");
  return data === true;
}
