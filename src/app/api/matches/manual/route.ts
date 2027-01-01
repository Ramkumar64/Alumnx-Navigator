import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { scoreJobMatch } from "@/lib/matching/score";

export const runtime = "nodejs";
const schema = z.object({
  title: z.string().trim().min(2).max(160),
  company: z.string().trim().min(1).max(160),
  location: z.string().trim().max(160).default(""),
  description: z.string().trim().min(30).max(12000),
  applyUrl: z.string().trim().url().max(2000).optional().or(z.literal("")),
  experienceMin: z.number().min(0).max(60).nullable().optional(),
  experienceMax: z.number().min(0).max(60).nullable().optional(),
});
const skillTerms = ["Python","JavaScript","TypeScript","Node.js","React","Next.js","Java","C++","SQL","PostgreSQL","MongoDB","FastAPI","Django","Flask","Machine Learning","Deep Learning","LLM","RAG","LangChain","Docker","Kubernetes","AWS","Azure","GCP","Git","Linux","REST API","GraphQL","Redis","PyTorch","TensorFlow","scikit-learn","Pandas","NumPy"];
const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const preferredSignals = /\b(preferred|nice[- ]to[- ]have|desirable|a plus|bonus|advantageous|ideally|would be beneficial)\b/i;
const requiredSignals = /\b(required|must[- ]have|mandatory|essential|minimum requirement)\b/i;
function detectSkills(description: string) {
  const required: string[] = [];
  const sentences = description.split(/(?<=[.!?;])\s+|\n+/);
  const sentences = description.split(/(?<=[.!?;])\\s+|\\n+/);
  for (const term of skillTerms) {
    const matching = sentences.filter(sentence => new RegExp(`(^|[^a-z0-9])${escapeRegex(term)}([^a-z0-9]|$)`, "i").test(sentence));
    if (!matching.length) continue;
    if (matching.some(sentence => preferredSignals.test(sentence))) preferred.push(term);
    else if (matching.some(sentence => requiredSignals.test(sentence))) required.push(term);
    else required.push(term);
  }
  return { required, preferred };
}

export async function POST(request: NextRequest) {
  let supabase;
  try { supabase = await createClient(); } catch { return NextResponse.json({error:"Authentication service is unavailable."},{status:503}); }
  const {data:{user},error:authError}=await supabase.auth.getUser();
  if(authError || !user) return NextResponse.json({error:"Sign in to evaluate a job."},{status:401});
  let body: unknown;
  try { body=await request.json(); } catch { return NextResponse.json({error:"Invalid JSON."},{status:400}); }
  const parsed=schema.safeParse(body);
  if(!parsed.success) return NextResponse.json({error:"Provide a title, company and a job description of at least 30 characters."},{status:400});
  if(parsed.data.experienceMin != null && parsed.data.experienceMax != null && parsed.data.experienceMin > parsed.data.experienceMax) return NextResponse.json({error:"Minimum experience cannot exceed maximum experience."},{status:400});
  const {data:profile,error:profileError}=await supabase.from("profiles").select("skills,resume_analysis,experience_summary,location").eq("user_id",user.id).maybeSingle();
  if(profileError) return NextResponse.json({error:"Could not load your profile."},{status:502});
  if(!profile) return NextResponse.json({error:"Create your candidate profile before evaluating a job."},{status:409});
  const analysis=profile.resume_analysis && typeof profile.resume_analysis==="object" ? profile.resume_analysis as {skills?:Array<{name?:string;classification?:string}>} : {};
  const skills=[...new Set([...(profile.skills??[]),...(analysis.skills??[]).filter(s=>s.classification==="explicit").map(s=>s.name??"")].filter(Boolean))];
  const description=parsed.data.description;
  const detected = detectSkills(description);
  const match=scoreJobMatch({skills,location:profile.location,preferredLocations:profile.location?[profile.location]:[]},{id:"manual",title:parsed.data.title,company:parsed.data.company,requiredSkills:detected.required,preferredSkills:detected.preferred,experienceMin:parsed.data.experienceMin??null,experienceMax:parsed.data.experienceMax??null,locations:parsed.data.location.split(/[,/|]/).map(s=>s.trim()).filter(Boolean)});
  return NextResponse.json({job:{title:parsed.data.title,company:parsed.data.company,location:parsed.data.location,applyUrl:parsed.data.applyUrl||null,detectedRequirements:{required:detected.required,preferred:detected.preferred}},match,source:"user-provided job description",note:"Skill classification uses nearby wording and is heuristic. Neutral mentions are treated as required; review the detected lists before relying on the score. No external job facts are verified."});
}
