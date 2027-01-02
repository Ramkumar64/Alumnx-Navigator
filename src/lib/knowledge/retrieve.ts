import "server-only";
import { getGeminiClient } from "@/lib/ai/gemini";
import type { SupabaseClient } from "@supabase/supabase-js";

export const KNOWLEDGE_EMBEDDING_MODEL = "gemini-embedding-001";
export const KNOWLEDGE_EMBEDDING_DIMENSIONS = 1536;
export const KNOWLEDGE_MIN_SIMILARITY = 0.5;

export type KnowledgeEvidence = {
  chunkId: string;
  sourceId: string;
  content: string;
  sectionPath: string[];
  pageNumber: number | null;
  sourceTitle: string;
  sourceUrl: string | null;
  similarity: number;
};

type RetrievalRow = {
  chunk_id: string;
  source_id: string;
  content: string;
  section_path: string[];
  page_number: number | null;
  source_title: string;
  source_url: string | null;
  similarity: number;
};

export async function retrieveKnowledgeEvidence(
  supabase: SupabaseClient,
  query: string,
  limit = 5,
): Promise<KnowledgeEvidence[]> {
  const normalizedQuery = query.trim();
  if (normalizedQuery.length < 3 || normalizedQuery.length > 1500) {
    throw new Error("Knowledge query must contain between 3 and 1,500 characters.");
  }
  const safeLimit = Math.min(Math.max(Math.trunc(limit), 1), 8);
  const response = await getGeminiClient().models.embedContent({
    model: KNOWLEDGE_EMBEDDING_MODEL,
    contents: normalizedQuery,
    config: { taskType: "RETRIEVAL_QUERY", outputDimensionality: KNOWLEDGE_EMBEDDING_DIMENSIONS },
  });
  const embedding = response.embeddings?.[0]?.values;
  if (!embedding || embedding.length !== KNOWLEDGE_EMBEDDING_DIMENSIONS || embedding.some(value => !Number.isFinite(value))) {
    throw new Error("Gemini returned an invalid Knowledge Base embedding.");
  }
  const { data, error } = await supabase.rpc("match_knowledge_chunks", {
    query_embedding: embedding,
    match_count: safeLimit,
    source_filter: null,
  });
  if (error) throw new Error("Knowledge Base vector search failed.");
  return normalizeKnowledgeRows((data ?? []) as RetrievalRow[]);
}

export function normalizeKnowledgeRows(rows: RetrievalRow[]): KnowledgeEvidence[] {
  return rows
    .filter((row) =>
      Number.isFinite(row.similarity) &&
      row.similarity >= KNOWLEDGE_MIN_SIMILARITY &&
      typeof row.chunk_id === "string" &&
      typeof row.source_id === "string" &&
      typeof row.content === "string" &&
      typeof row.source_title === "string"
    )
    .map((row) => ({
      chunkId: row.chunk_id,
      sourceId: row.source_id,
      content: row.content,
      sectionPath: Array.isArray(row.section_path) ? row.section_path : [],
      pageNumber: Number.isInteger(row.page_number) && row.page_number > 0 ? row.page_number : null,
      sourceTitle: row.source_title,
      sourceUrl: typeof row.source_url === "string" ? row.source_url : null,
      similarity: Number(row.similarity.toFixed(4)),
    }));
}

export function formatKnowledgeEvidence(evidence: KnowledgeEvidence[]): string {
  if (!evidence.length) return "NO RETRIEVED KNOWLEDGE BASE EVIDENCE. Do not make Alumnx-specific factual claims or invent policies, services, eligibility rules, contacts, or processes. You may still provide general career guidance when appropriate, clearly distinguishing it from Alumnx-specific facts.";
  return evidence.map((item, index) => {
    const section = item.sectionPath.length ? item.sectionPath.join(" > ") : "Unsectioned";
    const page = item.pageNumber ? ` | Page: ${item.pageNumber}` : "";
    const url = item.sourceUrl ? ` | Source URL: ${item.sourceUrl}` : "";
    return `[E${index + 1}] Source: ${item.sourceTitle} | Section: ${section}${page} | Similarity: ${item.similarity}${url}\n${item.content}`;
  }).join("\n\n");
}
