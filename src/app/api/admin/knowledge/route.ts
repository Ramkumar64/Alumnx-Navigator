import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getGeminiClient } from "@/lib/ai/gemini";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { chunkDocument } from "@/lib/knowledge/chunk";

export const runtime = "nodejs";
export const maxDuration = 60;

const schema = z.object({
  title: z.string().trim().min(3).max(200),
  content: z.string().trim().min(100).max(30000),
  sourceType: z.enum(["official_kb", "policy", "guide", "faq", "other"]).default("official_kb"),
  canonicalUrl: z.string().url().max(2000).optional(),
  sourceVersion: z.string().max(100).optional(),
  visibility: z.enum(["public", "internal"]).default("internal"),
});

export async function POST(request: NextRequest) {
  let auth;
  try { auth = await createClient(); }
  catch { return NextResponse.json({ error: "Authentication service is not configured." }, { status: 503 }); }
  let user;
  try {
    const { data, error: authError } = await auth.auth.getUser();
    if (authError) return NextResponse.json({ error: "Could not verify the current session." }, { status: 503 });
    user = data.user;
  } catch {
    return NextResponse.json({ error: "Could not verify the current session." }, { status: 503 });
  }
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  const admins = (process.env.ALUMNX_ADMIN_USER_IDS ?? "").split(",").map(id => id.trim()).filter(Boolean);
  if (!admins.includes(user.id)) return NextResponse.json({ error: "Administrator access required." }, { status: 403 });

  const length = Number(request.headers.get("content-length") ?? "0");
  if (length > 40000) return NextResponse.json({ error: "Document is too large." }, { status: 413 });

  let body: unknown;
  try { body = await request.json(); }
  catch { return NextResponse.json({ error: "Invalid JSON." }, { status: 400 }); }
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid document. Provide a title and 100–30,000 characters of text." }, { status: 400 });

  const chunks = chunkDocument(parsed.data.content);
  if (!chunks.length || chunks.length > 20) return NextResponse.json({ error: "Document must produce between 1 and 20 chunks." }, { status: 400 });

  const db = createAdminClient();
  const { data: source, error: sourceError } = await db.from("knowledge_sources").insert({
    title: parsed.data.title,
    source_type: parsed.data.sourceType,
    canonical_url: parsed.data.canonicalUrl ?? null,
    source_version: parsed.data.sourceVersion ?? null,
    visibility: parsed.data.visibility,
    status: "draft",
    uploaded_by: user.id,
    metadata: { ingestion: "admin-api", chunking: "heading-aware-v1" },
  }).select("id").single();
  if (sourceError || !source) return NextResponse.json({ error: "Could not create source record." }, { status: 500 });

  try {
    const rows = [];
    for (const chunk of chunks) {
      const embedding = await getGeminiClient().models.embedContent({
        model: "gemini-embedding-001",
        contents: chunk.content,
        config: { outputDimensionality: 1536, taskType: "RETRIEVAL_DOCUMENT" },
      });
      const vector = embedding.embeddings?.[0]?.values;
      if (!vector || vector.length !== 1536 || !vector.every(value => Number.isFinite(value))) {
        throw new Error("Embedding response did not contain 1536 finite dimensions.");
      }
      rows.push({
        source_id: source.id,
        chunk_index: chunk.chunkIndex,
        content: chunk.content,
        token_count: null,
        section_path: chunk.sectionPath,
        metadata: { embedding_model: "gemini-embedding-001" },
        embedding: vector,
      });
    }
    const { error: chunkError } = await db.from("knowledge_chunks").insert(rows);
    if (chunkError) throw chunkError;
    const { error: publishError } = await db.from("knowledge_sources")
      .update({ status: "published" }).eq("id", source.id);
    if (publishError) throw publishError;
    return NextResponse.json({ sourceId: source.id, chunksCreated: rows.length, status: "published" }, { status: 201 });
  } catch (error) {
    await db.from("knowledge_sources").update({
      status: "draft",
      metadata: { ingestion: "admin-api", error: "embedding_or_insert_failed" },
    }).eq("id", source.id);
    console.error("Knowledge ingestion failed", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ error: "Ingestion failed. The source remains unpublished; retry after checking gateway availability." }, { status: 502 });
  }
}
