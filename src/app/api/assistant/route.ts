import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getGeminiClient, GEMINI_MODEL } from "@/lib/ai/gemini";
import { NAVIGATOR_SYSTEM_INSTRUCTION } from "@/lib/ai/system-prompt";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
const requestSchema = z.object({ message: z.string().trim().min(1).max(4000) });

export async function POST(request: NextRequest) {
  let supabase;
  try {
    supabase = await createClient();
  } catch {
    return NextResponse.json({ error: "Authentication service is not configured." }, { status: 503 });
  }

  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: "Sign in to use the Navigator assistant." }, { status: 401 });
  }

  const contentLength = Number(request.headers.get("content-length") ?? "0");
  if (contentLength > 12000) return NextResponse.json({ error: "Request is too large." }, { status: 413 });

  let body: unknown;
  try { body = await request.json(); }
  catch { return NextResponse.json({ error: "Invalid JSON request." }, { status: 400 }); }

  const parsed = requestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Provide a message between 1 and 4,000 characters." }, { status: 400 });
  }
  if (!process.env.GEMINI_FDE_TALENT_HUNT_KEY) {
    return NextResponse.json({ error: "The assistant is not configured yet." }, { status: 503 });
  }

  try {
    const response = await getGeminiClient().models.generateContent({
      model: GEMINI_MODEL,
      contents: parsed.data.message,
      config: { systemInstruction: NAVIGATOR_SYSTEM_INSTRUCTION, maxOutputTokens: 900, temperature: 0.2 },
    });
    return NextResponse.json({ answer: response.text ?? "I couldn't generate a response. Please try again." });
  } catch (error) {
    console.error("Gemini request failed", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ error: "The assistant is temporarily unavailable. Please try again shortly." }, { status: 502 });
  }
}
