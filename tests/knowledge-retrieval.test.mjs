import test from "node:test";
import assert from "node:assert/strict";
import { normalizeKnowledgeRows, KNOWLEDGE_MIN_SIMILARITY } from "../src/lib/knowledge/normalize-results.ts";

function row(overrides = {}) {
  return {
    chunk_id: "chunk-1",
    source_id: "source-1",
    content: "The programme includes an evidence-based assessment.",
    section_path: ["Programme", "Assessment"],
    page_number: 4,
    source_title: "Official participant guide",
    source_url: "https://example.org/guide.pdf",
    similarity: 0.82,
    ...overrides,
  };
}

test("keeps evidence at or above the relevance threshold and preserves ranking order", () => {
  const result = normalizeKnowledgeRows([
    row({ chunk_id: "high", similarity: 0.91 }),
    row({ chunk_id: "boundary", similarity: KNOWLEDGE_MIN_SIMILARITY }),
    row({ chunk_id: "low", similarity: 0.49 }),
  ]);
  assert.deepEqual(result.map(item => item.chunkId), ["high", "boundary"]);
});

test("rejects non-finite similarity scores and malformed required fields", () => {
  const result = normalizeKnowledgeRows([
    row({ similarity: Number.NaN }),
    row({ similarity: Number.POSITIVE_INFINITY }),
    row({ chunk_id: null }),
    row({ content: null }),
    row({ source_title: null }),
  ]);
  assert.deepEqual(result, []);
});

test("rounds similarity and normalizes optional page, section and URL metadata", () => {
  const [result] = normalizeKnowledgeRows([
    row({ similarity: 0.876543, page_number: 0, section_path: null, source_url: null }),
  ]);
  assert.equal(result.similarity, 0.8765);
  assert.equal(result.pageNumber, null);
  assert.deepEqual(result.sectionPath, []);
  assert.equal(result.sourceUrl, null);
});

test("returns an empty evidence set when every result is below threshold", () => {
  assert.deepEqual(normalizeKnowledgeRows([
    row({ similarity: 0.1 }),
    row({ similarity: 0.4999 }),
  ]), []);
});
