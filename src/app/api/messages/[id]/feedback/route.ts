import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

const feedbackSchema = z.object({
  rating: z.union([z.literal(-1), z.literal(1)]),
});

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  let supabase;
  try { supabase = await createClient(); }
  catch { return NextResponse.json({ error: "Authentication service is unavailable." }, { status: 503 }); }

  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "Sign in to submit feedback." }, { status: 401 });

  const { id } = await context.params;
  if (!z.string().uuid().safeParse(id).success) {
    return NextResponse.json({ error: "Invalid message identifier." }, { status: 400 });
  }

  let body: unknown;
  try { body = await request.json(); }
  catch { return NextResponse.json({ error: "Invalid JSON." }, { status: 400 }); }
  const parsed = feedbackSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Feedback must be positive or negative." }, { status: 400 });

  const { data: message, error: messageError } = await supabase.from("messages")
    .select("id").eq("id", id).eq("user_id", user.id).eq("role", "assistant").maybeSingle();
  if (messageError) return NextResponse.json({ error: "Could not verify message ownership." }, { status: 502 });
  if (!message) return NextResponse.json({ error: "Assistant message not found." }, { status: 404 });

  const { error: insertError } = await supabase.from("message_feedback").insert({
    message_id: id,
    user_id: user.id,
    rating: parsed.data.rating,
  });
  if (insertError?.code === "23505") {
    return NextResponse.json({ error: "Feedback has already been submitted for this answer." }, { status: 409 });
  }
  if (insertError) return NextResponse.json({ error: "Feedback could not be saved." }, { status: 500 });

  return NextResponse.json({ success: true, rating: parsed.data.rating }, { status: 201 });
}
