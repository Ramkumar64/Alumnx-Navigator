import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { searchAlumnxJobsByKeyword } from "@/lib/mcp/alumnx";
import { consumeApiRateLimit } from "@/lib/security/rate-limit";

const schema = z.object({ keyword: z.string().trim().min(2).max(120) });

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return NextResponse.json({ error: "Sign in to search jobs." }, { status: 401 });
  try {
    if (!await consumeApiRateLimit(supabase, "job_search")) {
      return NextResponse.json({ error: "You've reached the job-search request limit. Please wait a minute and try again." }, {
        status: 429, headers: { "Retry-After": "60" },
      });
    }
  } catch {
    return NextResponse.json({ error: "Request protection is temporarily unavailable. Please try again shortly." }, { status: 503 });
  }
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid JSON." }, { status: 400 }); }
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Enter a job title or keyword." }, { status: 400 });
  try {
    const result = await searchAlumnxJobsByKeyword(parsed.data.keyword);
    return NextResponse.json({ result, source: "Alumnx Jobs MCP", tool: "search_jobs_by_keyword" });
  } catch (error) {
    console.error("Alumnx job search failed", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ error: "Alumnx job search is unavailable or its tool schema needs configuration." }, { status: 502 });
  }
}
