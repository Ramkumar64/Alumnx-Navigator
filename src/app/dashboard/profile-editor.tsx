"use client";
import { useState } from "react";

type Profile = { full_name: string; headline: string; location: string; skills: string[]; experience_summary: string };

export function ProfileEditor({ profile }: { profile: Profile }) {
  const [form, setForm] = useState({ ...profile, skillsText: profile.skills.join(", ") });
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true); setStatus("");
    try {
      const response = await fetch("/api/profile", {
        method: "PATCH", headers: { "content-type": "application/json" },
        body: JSON.stringify({
          fullName: form.full_name, headline: form.headline, location: form.location,
          skills: form.skillsText.split(",").map(skill => skill.trim()).filter(Boolean),
          experienceSummary: form.experience_summary,
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Could not save profile.");
      setStatus("Profile saved.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Could not save profile.");
    } finally { setBusy(false); }
  }

  return <form onSubmit={save} className="mt-4 grid gap-3">
    {([
      ["full_name", "Full name"], ["headline", "Professional headline"], ["location", "Location"],
      ["skillsText", "Skills (comma separated)"], ["experience_summary", "Experience summary"],
    ] as const).map(([key, label]) => <label key={key} className="grid gap-1 text-sm font-semibold text-slate-700">{label}
      {key === "experience_summary" ? <textarea rows={3} value={form[key]} onChange={e => setForm({ ...form, [key]: e.target.value })} className="rounded-xl border border-slate-200 p-3 font-normal" /> :
      <input value={form[key]} onChange={e => setForm({ ...form, [key]: e.target.value })} className="rounded-xl border border-slate-200 p-3 font-normal" />}
    </label>)}
    <div className="flex items-center gap-3"><button disabled={busy} className="rounded-full bg-[#3157d5] px-5 py-2.5 text-sm font-bold text-white disabled:opacity-60">{busy ? "Saving…" : "Save profile"}</button><span role="status" className="text-sm text-slate-600">{status}</span></div>
  </form>;
}
