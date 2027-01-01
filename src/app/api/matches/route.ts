import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { scoreJobMatch } from "@/lib/matching/score";

const schema = z.object({ preferredLocations: z.array(z.string().trim().min(1).max(100)).max(20).default([]) });

type Requirement = { skill?: string; name?: string; required?: boolean };

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return NextResponse.json({ error: "Sign in to see job matches." }, { status: 401 });
  let body: unknown;
  try { body = await request.json(); } catch { body = {}; }
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid match preferences." }, { status: 400 });

  const [{ data: profile }, { data: jobs, error: jobsError }] = await Promise.all([
    supabase.from("profiles").select("skills,resume_analysis").eq("user_id", user.id).maybeSingle(),
    supabase.from("jobs").select("id,title,company,location,experience_min,experience_max,requirements,apply_url")
      .eq("status", "active").or("expires_at.is.null,expires_at.gt.now()").limit(100),
  ]);
  if (jobsError) return NextResponse.json({ error: "Job search is temporarily unavailable." }, { status: 502 });
  if (!profile) return NextResponse.json({ error: "Create your candidate profile before matching jobs." }, { status: 409 });

  const analysis = profile.resume_analysis && typeof profile.resume_analysis === "object" ? profile.resume_analysis as { skills?: Array<{ name?: string; classification?: string }> } : {};
  const skills = [...new Set([...(profile.skills ?? []), ...(analysis.skills ?? []).filter(skill => skill.classification === "explicit").map(skill => skill.name ?? "")].filter(Boolean))];
  const results = (jobs ?? []).map(job => {
    const req: Requirement[] = Array.isArray(job.requirements) ? job.requirements as Requirement[] : [];
    const requiredSkills = req.filter(item => item.required !== false).map(item => item.skill ?? item.name ?? "").filter(Boolean);
    const preferredSkills = req.filter(item => item.required === false).map(item => item.skill ?? item.name ?? "").filter(Boolean);
    const locations: string[] = (job.location ?? "").split(/[,/|]/).map((part: string) => part.trim()).filter(Boolean);
    return { job, match: scoreJobMatch({ skills, preferredLocations: parsed.data.preferredLocations }, {
      id: job.id, title: job.title, company: job.company, requiredSkills, preferredSkills,
      experienceMin: job.experience_min, experienceMax: job.experience_max, locations, applyUrl: job.apply_url,
    }) };
  }).sort((a, b) => {
    const rank = { eligible: 0, needs_review: 1, ineligible: 2 };
    return rank[a.match.eligibilityStatus] - rank[b.match.eligibilityStatus] || b.match.score - a.match.score;
  });

  return NextResponse.json({ matches: results, source: "jobs_table", note: "Only jobs already present in Navigator are scored. External MCP search results are not automatically imported." });
}
