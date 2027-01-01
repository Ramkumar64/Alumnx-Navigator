import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const ALLOWED_TYPES = new Set([
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]);

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return NextResponse.json({ error: "Sign in before uploading a resume." }, { status: 401 });

  let form: FormData;
  try { form = await request.formData(); }
  catch { return NextResponse.json({ error: "Invalid upload request." }, { status: 400 }); }

  const file = form.get("resume");
  if (!(file instanceof File)) return NextResponse.json({ error: "Choose a PDF or DOCX resume." }, { status: 400 });
  if (!ALLOWED_TYPES.has(file.type)) return NextResponse.json({ error: "Only PDF and DOCX files are supported." }, { status: 415 });
  if (file.size < 1 || file.size > MAX_FILE_SIZE) return NextResponse.json({ error: "Resume must be between 1 byte and 10 MB." }, { status: 413 });

  const extension = file.type === "application/pdf" ? "pdf" : "docx";
  const assetId = randomUUID();
  const storagePath = `${user.id}/${assetId}.${extension}`;
  const bytes = new Uint8Array(await file.arrayBuffer());

  const { error: uploadError } = await supabase.storage.from("private-resumes").upload(storagePath, bytes, {
    contentType: file.type,
    upsert: false,
  });
  if (uploadError) {
    console.error("Resume storage upload failed", uploadError.message);
    return NextResponse.json({ error: "Resume upload failed. Please try again." }, { status: 502 });
  }

  const { data, error: recordError } = await supabase.from("resume_assets").insert({
    id: assetId,
    user_id: user.id,
    storage_path: storagePath,
    original_filename: file.name.replace(/[\\/\0-\x1f]/g, "_").slice(0, 200),
    mime_type: file.type,
    file_size_bytes: file.size,
    processing_status: "uploaded",
  }).select("id,original_filename,file_size_bytes,processing_status,created_at").single();

  if (recordError || !data) {
    await supabase.storage.from("private-resumes").remove([storagePath]);
    console.error("Resume metadata insert failed", recordError?.message ?? "No record returned");
    return NextResponse.json({ error: "Could not save resume metadata." }, { status: 500 });
  }

  return NextResponse.json({ resume: data }, { status: 201 });
}
