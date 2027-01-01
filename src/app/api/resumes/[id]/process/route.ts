import { createHash } from "node:crypto";
import pdfParse from "pdf-parse";
import mammoth from "mammoth";
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const maxDuration = 30;

const MAX_EXTRACTED_CHARS = 60_000;

function normalizeExtractedText(value: string) {
  return value
    .replace(/\u0000/g, "")
    .replace(/[\u0001-\u0008\u000B\u000C\u000E-\u001F]/g, " ")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, MAX_EXTRACTED_CHARS);
}

export async function POST(_request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "Sign in to process your resume." }, { status: 401 });

  const { data: asset, error: assetError } = await supabase.from("resume_assets")
    .select("id,storage_path,mime_type,processing_status")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (assetError || !asset) return NextResponse.json({ error: "Resume not found." }, { status: 404 });
  if (asset.processing_status === "processed") return NextResponse.json({ error: "Resume has already been processed." }, { status: 409 });

  // Claim processing with one conditional UPDATE so two simultaneous requests
  // cannot both download and parse the same private file.
  const { data: claimedAsset, error: claimError } = await supabase
    .from("resume_assets")
    .update({ processing_status: "processing" })
    .eq("id", id)
    .eq("user_id", user.id)
    .in("processing_status", ["uploaded", "failed"])
    .select("id")
    .maybeSingle();

  if (claimError) {
    console.error("Resume processing claim failed", claimError.message);
    return NextResponse.json({ error: "Resume processing is temporarily unavailable. Please try again." }, { status: 503 });
  }
  if (!claimedAsset) {
    return NextResponse.json({ error: "This resume is already being processed or has already been processed." }, { status: 409 });
  }

  try {
    const { data: file, error: downloadError } = await supabase.storage.from("private-resumes").download(asset.storage_path);
    if (downloadError || !file) throw new Error("Stored resume could not be downloaded.");

    const buffer = Buffer.from(await file.arrayBuffer());
    let extracted = "";

    if (asset.mime_type === "application/pdf") {
      if (buffer.subarray(0, 5).toString("ascii") !== "%PDF-") throw new Error("The uploaded file is not a valid PDF.");
      const parsed = await pdfParse(buffer, { max: 20 });
      extracted = parsed.text;
    } else if (asset.mime_type === "application/vnd.openxmlformats-officedocument.wordprocessingml.document") {
      if (buffer.subarray(0, 2).toString("ascii") !== "PK") throw new Error("The uploaded file is not a valid DOCX document.");
      const parsed = await mammoth.extractRawText({ buffer });
      extracted = parsed.value;
    } else {
      throw new Error("Unsupported resume format.");
    }

    const extractedText = normalizeExtractedText(extracted);
    if (extractedText.length < 80) throw new Error("Not enough readable text was found. Upload a text-based PDF or DOCX. Scanned or image-only PDFs are not accepted.");

    const { error: updateError } = await supabase.from("resume_assets").update({
      extracted_text: extractedText,
      processing_status: "processed",
      metadata: { extracted_characters: extractedText.length, extraction_method: asset.mime_type === "application/pdf" ? "pdf-parse" : "mammoth", extracted_text_sha256: createHash("sha256").update(extractedText).digest("hex") },
    }).eq("id", id).eq("user_id", user.id);

    if (updateError) throw new Error("Extracted text could not be saved.");
    return NextResponse.json({ resume: { id, processing_status: "processed", extracted_characters: extractedText.length } });
  } catch (error) {
    await supabase.from("resume_assets").update({ processing_status: "failed" }).eq("id", id).eq("user_id", user.id);
    console.error("Resume extraction failed", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({
      error: error instanceof Error ? error.message : "Resume extraction failed.",
    }, { status: 422 });
  }
}
