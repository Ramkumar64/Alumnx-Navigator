try { process.loadEnvFile(".env.local"); } catch { /* CI or shell environment may provide variables directly. */ }
try { process.loadEnvFile(".env"); } catch { /* Optional local fallback. */ }
import { createHash } from "node:crypto";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import pdfParse from "pdf-parse";
import { GoogleGenAI } from "@google/genai";
import { createClient } from "@supabase/supabase-js";

const required = ["GEMINI_FDE_TALENT_HUNT_KEY", "NEXT_PUBLIC_SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY"];
for (const key of required) {
  if (!process.env[key]) throw new Error(`Missing required environment variable: ${key}`);
}

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_FDE_TALENT_HUNT_KEY,
  httpOptions: { baseUrl: "https://fde-talent-hunt-geminikeys.onrender.com" },
});
const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const inputDir = path.resolve("knowledge/sources");
const MAX_CHARS = 2400;
const OVERLAP = 320;
const EMBEDDING_MODEL = "gemini-embedding-001";
const DIMENSIONS = 1536;
let lastEmbeddingRequestAt = 0;

function splitPage(text, pageNumber) {
  const paragraphs = text.replace(/\r/g, "").split(/\n\s*\n/).map(x => x.replace(/\s+/g, " ").trim()).filter(Boolean);
  const chunks = [];
  let buffer = "";
  for (const paragraph of paragraphs) {
    if (paragraph.length > MAX_CHARS) {
      if (buffer) chunks.push(buffer);
      buffer = "";
      let start = 0;
      while (start < paragraph.length) {
        const end = Math.min(start + MAX_CHARS, paragraph.length);
        chunks.push(paragraph.slice(start, end));
        if (end === paragraph.length) break;
        start = end - OVERLAP;
      }
    } else if (!buffer) buffer = paragraph;
    else if (buffer.length + paragraph.length + 2 <= MAX_CHARS) buffer += "\n\n" + paragraph;
    else {
      chunks.push(buffer);
      buffer = buffer.slice(-OVERLAP) + "\n\n" + paragraph;
    }
  }
  if (buffer) chunks.push(buffer);
  return chunks.map(content => ({ content, page_number: pageNumber, section_path: [] }));
}

async function readPdfPages(filePath) {
  const buffer = await readFile(filePath);
  const pages = [];
  await pdfParse(buffer, {
    pagerender: async page => {
      const content = await page.getTextContent();
      const text = content.items.map(item => ("str" in item ? item.str : "")).join(" ");
      pages.push(text);
      return text;
    },
  });
  return { buffer, pages };
}

async function embedBatch(texts) {
  const waitMs = Math.max(0, 2100 - (Date.now() - lastEmbeddingRequestAt));
  if (waitMs) await new Promise(resolve => setTimeout(resolve, waitMs));
  lastEmbeddingRequestAt = Date.now();
  const response = await ai.models.embedContent({
    model: EMBEDDING_MODEL,
    contents: texts,
    config: { taskType: "RETRIEVAL_DOCUMENT", outputDimensionality: DIMENSIONS },
  });
  const vectors = (response.embeddings ?? []).map(item => item.values ?? []);
  if (vectors.length !== texts.length || vectors.some(v => v.length !== DIMENSIONS || v.some(n => !Number.isFinite(n)))) {
    throw new Error("Embedding response did not match the expected 1,536-dimensional vectors.");
  }
  return vectors;
}

async function ingest(fileName, title, sourceType, canonicalUrl) {
  const filePath = path.join(inputDir, fileName);
  const { buffer, pages } = await readPdfPages(filePath);
  const checksum = createHash("sha256").update(buffer).digest("hex");
  const { data: existing, error: lookupError } = await supabase
    .from("knowledge_sources").select("id,status").eq("checksum", checksum).maybeSingle();
  if (lookupError) throw lookupError;
  if (existing?.status === "published") {
    console.log(`SKIP ${title}: identical published source already exists.`);
    return;
  }

  const { data: source, error: sourceError } = await supabase.from("knowledge_sources").insert({
    title, source_type: sourceType, canonical_url: canonicalUrl, source_version: "2027-01-01",
    visibility: "public", status: "draft", checksum,
    metadata: { original_file: fileName, page_count: pages.length, embedding_model: EMBEDDING_MODEL, embedding_dimensions: DIMENSIONS },
  }).select("id").single();
  if (sourceError) throw sourceError;

  const chunks = pages.flatMap((pageText, index) => splitPage(pageText, index + 1));
  if (!chunks.length) throw new Error(`No extractable text found in ${fileName}; scanned PDFs need OCR before ingestion.`);
  console.log(`Embedding ${chunks.length} chunks from ${title}...`);

  const rows = [];
  for (let start = 0; start < chunks.length; start += 100) {
    const batch = chunks.slice(start, start + 100);
    const vectors = await embedBatch(batch.map(chunk => chunk.content));
    batch.forEach((chunk, index) => rows.push({
      source_id: source.id, chunk_index: start + index, content: chunk.content,
      page_number: chunk.page_number, section_path: chunk.section_path,
      token_count: null, metadata: { embedding_model: EMBEDDING_MODEL }, embedding: vectors[index],
    }));
  }

  for (let start = 0; start < rows.length; start += 100) {
    const { error } = await supabase.from("knowledge_chunks").insert(rows.slice(start, start + 100));
    if (error) throw error;
  }
  const { error: publishError } = await supabase.from("knowledge_sources").update({ status: "published" }).eq("id", source.id);
  if (publishError) throw publishError;
  console.log(`PUBLISHED ${title}: ${pages.length} pages, ${rows.length} chunks.`);
}

const files = (await readdir(inputDir)).filter(name => name.toLowerCase().endsWith(".pdf"));
const specs = [
  { file: "Alumnx-AI-Labs-Overview.pdf", title: "Alumnx AI Labs — Company and Program Overview", type: "official_kb", url: "https://alumnx.com/" },
  { file: "Alumnx-FDE-Talent-Hunt-Participant-Guide.pdf", title: "Alumnx AI FDE Talent Hunt — Participant Guide", type: "guide", url: "https://alumnx.com/fde-talent-hunt" },
];
for (const spec of specs) {
  if (!files.includes(spec.file)) {
    console.error(`Missing ${path.join(inputDir, spec.file)}. Copy and rename the two official PDFs as documented in knowledge/README.md.`);
    process.exitCode = 1;
    continue;
  }
  await ingest(spec.file, spec.title, spec.type, spec.url);
}
