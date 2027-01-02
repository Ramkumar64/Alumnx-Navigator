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

export type RetrievalRow = {
  chunk_id: string;
  source_id: string;
  content: string;
  section_path: string[];
  page_number: number | null;
  source_title: string;
  source_url: string | null;
  similarity: number;
};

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
      pageNumber: typeof row.page_number === "number" && Number.isInteger(row.page_number) && row.page_number > 0 ? row.page_number : null,
      sourceTitle: row.source_title,
      sourceUrl: typeof row.source_url === "string" ? row.source_url : null,
      similarity: Number(row.similarity.toFixed(4)),
    }));
}
