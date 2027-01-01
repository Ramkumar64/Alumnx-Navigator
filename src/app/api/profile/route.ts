import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const schema = z.object({
  fullName: z.string().trim().max(120).default(""),
  headline: z.string().trim().max(160).default(""),
  location: z.string().trim().max(120).default(""),
  skills: z.array(z.string().trim().min(1).max(80)).max(60),
  experienceSummary: z.string().trim().max(1200).default(""),
});

export async function PATCH(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return NextResponse.json({ error: "Sign in to edit your profile." }, { status: 401 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid JSON." }, { status: 400 }); }
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Profile fields are invalid or too long." }, { status: 400 });

  const { data, error: saveError } = await supabase.from("profiles").upsert({
    user_id: user.id, full_name: parsed.data.fullName, headline: parsed.data.headline,
    location: parsed.data.location, skills: [...new Set(parsed.data.skills)],
    experience_summary: parsed.data.experienceSummary,
  }, { onConflict: "user_id" }).select("user_id,full_name,headline,location,skills,experience_summary").single();
  if (saveError || !data) return NextResponse.json({ error: "Could not save your profile." }, { status: 500 });
  return NextResponse.json({ profile: data });
}
