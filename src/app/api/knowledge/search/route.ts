import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { retrieveKnowledgeEvidence } from "@/lib/knowledge/retrieve";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

const schema = z.object({ query: z.string().trim().min(3).max(1500), limit: z.number().int().min(1).max(8).default(5) });

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in to search the Knowledge Base." }, { status: 401 });

  let body: unknown;
  try {
    const results = await retrieveKnowledgeEvidence(supabase, parsed.data.query, parsed.data.limit);
    return NextResponse.json({ results, evidenceSufficient: results.length > 0 });
  } catch (error) {
    console.error("Knowledge retrieval failed", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ error: "Knowledge retrieval is temporarily unavailable." }, { status: 502 });
  }
}
