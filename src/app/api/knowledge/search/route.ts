import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getGeminiClient } from "@/lib/ai/gemini";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

const schema = z.object({ query: z.string().trim().min(3).max(1500), limit: z.number().int().min(1).max(8).default(5) });

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in to search the Knowledge Base." }, { status: 401 });

  let body: unknown;
  try { body = await request.json(); }
  catch { return NextResponse.json({ error: "Invalid JSON." }, { status: 400 }); }
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Provide a query between 3 and 1,500 characters." }, { status: 400 });

  try {
    const result = await getGeminiClient().models.embedContent({
      model: "gemini-embedding-001",
      contents: parsed.data.query,
      config: { outputDimensionality: 1536, taskType: "RETRIEVAL_QUERY" },
    });
    const embedding = result.embeddings?.[0]?.values;
    if (!embedding || embedding.length !== 1536) throw new Error("Invalid query embedding.");
    const { data, error } = await supabase.rpc("match_knowledge_chunks", {
      query_embedding: embedding,
      match_count: parsed.data.limit,
      source_filter: null,
    });
    if (error) throw error;
    const evidence = (data ?? []).filter((row: { similarity: number }) => row.similarity >= 0.35);
    return NextResponse.json({
      results: evidence.map((row: { chunk_id: string; source_id: string; content: string; section_path: string[]; page_number: number | null; source_title: string; source_url: string | null; similarity: number }) => ({
        chunkId: row.chunk_id,
        sourceId: row.source_id,
        content: row.content,
        sectionPath: row.section_path,
        pageNumber: row.page_number,
        sourceTitle: row.source_title,
        sourceUrl: row.source_url,
        similarity: Number(row.similarity.toFixed(4)),
      })),
      evidenceSufficient: evidence.length > 0,
    });
  } catch (error) {
    console.error("Knowledge retrieval failed", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ error: "Knowledge retrieval is temporarily unavailable." }, { status: 502 });
  }
}
