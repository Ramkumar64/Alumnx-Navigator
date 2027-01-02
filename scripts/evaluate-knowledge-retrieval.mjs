import { readFile } from "node:fs/promises";
import { GoogleGenAI } from "@google/genai";
import { createClient } from "@supabase/supabase-js";

const required = ["GEMINI_FDE_TALENT_HUNT_KEY", "NEXT_PUBLIC_SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY"];
for (const name of required) {
  if (!process.env[name]) throw new Error(`Missing required environment variable: ${name}`);
}

const cases = JSON.parse(await readFile(new URL("../evals/knowledge-retrieval.json", import.meta.url), "utf8"));
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_FDE_TALENT_HUNT_KEY,
  httpOptions: { baseUrl: "https://fde-talent-hunt-geminikeys.onrender.com" },
});
const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const results = [];
for (const item of cases) {
  const embedded = await ai.models.embedContent({
    model: "gemini-embedding-001",
    contents: item.query,
    config: { taskType: "RETRIEVAL_QUERY", outputDimensionality: 1536 },
  });
  const vector = embedded.embeddings?.[0]?.values;
  if (!vector || vector.length !== 1536) throw new Error(`Invalid embedding for ${item.id}`);
  const { data, error } = await supabase.rpc("match_knowledge_chunks", {
    query_embedding: vector,
    match_count: 5,
    source_filter: null,
  });
  if (error) throw new Error(`Retrieval failed for ${item.id}: ${error.message}`);
  const rows = data ?? [];
  const rank = rows.findIndex(row =>
    row.source_title === item.expected_title && item.expected_pages.includes(row.page_number)
  );
  results.push({
    id: item.id,
    hit_at_5: rank >= 0,
    reciprocal_rank: rank >= 0 ? 1 / (rank + 1) : 0,
    expected: { title: item.expected_title, pages: item.expected_pages },
    retrieved: rows.map(row => ({ title: row.source_title, page: row.page_number, similarity: Number(row.similarity) })),
  });
}

const recallAt5 = results.filter(item => item.hit_at_5).length / results.length;
const mrr = results.reduce((sum, item) => sum + item.reciprocal_rank, 0) / results.length;
console.log(JSON.stringify({
  cases: results.length,
  recall_at_5: Number(recallAt5.toFixed(3)),
  mean_reciprocal_rank: Number(mrr.toFixed(3)),
  results,
}, null, 2));
