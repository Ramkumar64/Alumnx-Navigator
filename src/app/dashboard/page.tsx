import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { signOut } from "@/app/login/actions";
import { ResumeUpload } from "./resume-upload";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) redirect("/login");

  const { data: profile } = await supabase.from("profiles")
    .select("full_name,headline,location,skills,experience_summary")
    .eq("user_id", user.id).maybeSingle();

  return (
    <main className="min-h-screen px-6 py-10">
      <div className="mx-auto max-w-5xl">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <Link href="/" className="text-lg font-extrabold">alumnx <span className="text-[#3157d5]">navigator</span></Link>
          <form action={signOut}><button className="rounded-full border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold">Sign out</button></form>
        </header>
        <section className="mt-12 rounded-3xl bg-white p-8 shadow-sm ring-1 ring-slate-200">
          <p className="text-xs font-bold tracking-[.16em] text-[#3157d5]">PRIVATE CAREER WORKSPACE</p>
          <h1 className="mt-3 text-4xl font-extrabold">Welcome to Navigator.</h1>
          <p className="mt-3 text-slate-600">Signed in as {user.email}</p>
          <div className="mt-8 grid gap-4 md:grid-cols-2">
            <article className="rounded-2xl border border-slate-200 p-5"><h2 className="font-bold">Your profile</h2><p className="mt-2 text-sm text-slate-600">{profile?.headline ?? "Your career profile is ready to be created."}</p><p className="mt-3 text-xs text-slate-500">{profile?.skills?.length ? profile.skills.join(", ") : "No skills added yet."}</p></article>
            <article className="rounded-2xl border border-slate-200 p-5"><h2 className="font-bold">Evidence-first intelligence</h2><p className="mt-2 text-sm leading-6 text-slate-600">Your Knowledge Base and job intelligence workspace are being built. Recommendations will appear only when supported by evidence.</p></article>
            <article className="rounded-2xl border border-slate-200 p-5 md:col-span-2"><h2 className="font-bold">Your resume</h2><p className="mt-2 text-sm text-slate-600">Upload a resume to your private workspace. Only your signed-in account can access the stored file.</p><ResumeUpload /></article>
          </div>
        </section>
      </div>
    </main>
  );
}
