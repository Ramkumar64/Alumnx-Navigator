import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { retrieveKnowledgeEvidence } from "@/lib/knowledge/retrieve";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

const schema = z.object({
  query: z.string().trim().min(3).max(1500),
  limit: z.number().int().min(1).max(8).default(5),
});

export async function POST(request: NextRequest) {
  let supabase;
  try {
    supabase = await createClient();
  } catch {
    return NextResponse.json({ error: "Authentication service is not configured." }, { status: 503 });
  }
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "Sign in to search the Knowledge Base." }, { status: 401 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Provide a query between 3 and 1,500 characters and a result limit from 1 to 8." }, { status: 400 });
  }

  try {
    const results = await retrieveKnowledgeEvidence(supabase, parsed.data.query, parsed.data.limit);
    return NextResponse.json({ results, evidenceSufficient: results.length > 0 });
  } catch (error) {
    console.error("Knowledge retrieval failed", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ error: "Knowledge retrieval is temporarily unavailable." }, { status: 502 });
  }
}
