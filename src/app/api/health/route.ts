import { NextResponse } from "next/server";
export function GET() {
  return NextResponse.json({ status:"ok", service:"alumnx-navigator", checks:{
    application:"ok",
    geminiConfigured:Boolean(process.env.GEMINI_FDE_TALENT_HUNT_KEY),
    supabaseConfigured:Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
  }});
}