import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

const createSchema = z.object({ conversationId: z.string().uuid().optional() });

export async function GET() {
  let supabase;
  try { supabase = await createClient(); }
  catch { return NextResponse.json({ error: "Authentication service is unavailable." }, { status: 503 }); }

  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return NextResponse.json({ error: "Sign in to view conversation history." }, { status: 401 });

  const { data: conversations, error: conversationError } = await supabase
    .from("conversations").select("id,title,updated_at").eq("user_id", user.id)
    .order("updated_at", { ascending: false }).limit(20);
  if (conversationError) return NextResponse.json({ error: "Conversation history is temporarily unavailable." }, { status: 502 });

  const ids = (conversations ?? []).map(item => item.id);
  if (!ids.length) return NextResponse.json({ conversations: [], messages: [] });

  const { data: messages, error: messagesError } = await supabase
    .from("messages").select("id,conversation_id,role,content,created_at,sources,evidence_sufficient")
    .eq("user_id", user.id).in("conversation_id", ids)
    .in("role", ["user", "assistant"]).order("created_at", { ascending: true }).limit(200);
  if (messagesError) return NextResponse.json({ error: "Conversation messages are temporarily unavailable." }, { status: 502 });

  const messageIds = (messages ?? []).filter(item => item.role === "assistant").map(item => item.id);
  const { data: feedback, error: feedbackError } = messageIds.length
    ? await supabase.from("message_feedback").select("message_id,rating").eq("user_id", user.id).in("message_id", messageIds)
    : { data: [], error: null };
  if (feedbackError) return NextResponse.json({ error: "Conversation feedback is temporarily unavailable." }, { status: 502 });

  const feedbackByMessage = new Map((feedback ?? []).map(item => [item.message_id, item.rating]));
  const messagesWithFeedback = (messages ?? []).map(item => ({
    ...item,
    feedback: feedbackByMessage.get(item.id) ?? null,
  }));

  return NextResponse.json({ conversations, messages: messagesWithFeedback });
}

export async function POST(request: NextRequest) {
  let supabase;
  try { supabase = await createClient(); }
  catch { return NextResponse.json({ error: "Authentication service is unavailable." }, { status: 503 }); }

  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return NextResponse.json({ error: "Sign in to manage conversations." }, { status: 401 });

  let body: unknown;
  try { body = await request.json(); }
  catch { return NextResponse.json({ error: "Invalid JSON." }, { status: 400 }); }
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid conversation identifier." }, { status: 400 });

  if (parsed.data.conversationId) {
    const { data, error: lookupError } = await supabase.from("conversations")
      .select("id").eq("id", parsed.data.conversationId).eq("user_id", user.id).maybeSingle();
    if (lookupError) return NextResponse.json({ error: "Could not verify conversation ownership." }, { status: 502 });
    if (!data) return NextResponse.json({ error: "Conversation not found." }, { status: 404 });
    return NextResponse.json({ conversationId: data.id });
  }

  const { data, error: insertError } = await supabase.from("conversations")
    .insert({ user_id: user.id, title: "New Navigator conversation" }).select("id").single();
  if (insertError || !data) return NextResponse.json({ error: "Could not create a conversation." }, { status: 500 });
  return NextResponse.json({ conversationId: data.id }, { status: 201 });
}
