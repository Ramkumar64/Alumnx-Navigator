"use client";

import { useState } from "react";

type Match = {
  job: { id: string; title: string; company: string; location: string | null; apply_url: string | null };
  match: { eligibilityStatus: "eligible" | "needs_review" | "ineligible"; score: number; matchedRequiredSkills: string[]; missingRequiredSkills: string[]; reasons: string[] };
};

export function JobWorkspace() {
  const [keyword, setKeyword] = useState("");
  const [locations, setLocations] = useState("Chennai, Bengaluru, Hyderabad, Pune, Remote");
  const [searchResult, setSearchResult] = useState<unknown>(null);
  const [matches, setMatches] = useState<Match[]>([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState<"search" | "match" | null>(null);

  async function searchJobs(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy("search"); setMessage(""); setSearchResult(null);
    try {
      const response = await fetch("/api/jobs/search", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ keyword }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Job search failed.");
      setSearchResult(data.result);
    } catch (error) { setMessage(error instanceof Error ? error.message : "Job search failed."); }
    finally { setBusy(null); }
  }

  async function loadMatches() {
    setBusy("match"); setMessage(""); setMatches([]);
    try {
      const preferredLocations = locations.split(",").map(value => value.trim()).filter(Boolean);
      const response = await fetch("/api/matches", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ preferredLocations }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Could not calculate matches.");
      setMatches(data.matches ?? []);
      if (!data.matches?.length) setMessage("No active jobs are stored yet. Search the Alumnx jobs service above; imported jobs are not assumed or fabricated.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Could not calculate matches."); }
    finally { setBusy(null); }
  }

  return <div>
    <p className="text-xs font-bold tracking-widest text-[#3157d5]">CAREER OPPORTUNITIES</p>
    <h2 className="mt-2 text-xl font-bold">Find roles and evaluate fit</h2>
    <form onSubmit={searchJobs} className="mt-4 flex flex-col gap-3 sm:flex-row">
      <input value={keyword} onChange={event => setKeyword(event.target.value)} minLength={2} maxLength={120} required placeholder="Search role, e.g. AI Engineer" className="min-w-0 flex-1 rounded-xl border border-slate-200 px-4 py-3 text-sm" />
      <button disabled={busy !== null} className="rounded-xl bg-[#3157d5] px-5 py-3 text-sm font-bold text-white disabled:opacity-50">{busy === "search" ? "Searching…" : "Search Alumnx jobs"}</button>
    </form>
    <p className="mt-2 text-xs text-slate-500">Uses the approved keyword-search MCP tool when its endpoint and token are configured.</p>
    {searchResult !== null && <pre className="mt-3 max-h-72 overflow-auto whitespace-pre-wrap break-words rounded-xl bg-slate-50 p-4 text-xs text-slate-700">{JSON.stringify(searchResult, null, 2)}</pre>}
    <div className="mt-6 border-t border-slate-100 pt-5">
      <label className="grid gap-1 text-sm font-semibold text-slate-700">Preferred locations
        <input value={locations} onChange={event => setLocations(event.target.value)} className="rounded-xl border border-slate-200 px-4 py-3 font-normal" />
      </label>
      <button onClick={loadMatches} disabled={busy !== null} className="mt-3 rounded-xl border border-slate-300 px-5 py-3 text-sm font-bold disabled:opacity-50">{busy === "match" ? "Scoring…" : "Score stored jobs against my profile"}</button>
    </div>
    {message && <p role="status" className="mt-3 text-sm text-slate-600">{message}</p>}
    {matches.length > 0 && <div className="mt-4 grid gap-3">{matches.map(item => <div key={item.job.id} className="rounded-xl bg-slate-50 p-4">
      <div className="flex flex-wrap items-start justify-between gap-2"><div><h3 className="font-bold">{item.job.title}</h3><p className="text-sm text-slate-600">{item.job.company}{item.job.location ? ` · ${item.job.location}` : ""}</p></div><span className="rounded-full bg-white px-3 py-1 text-xs font-bold">{item.match.eligibilityStatus.replace("_", " ")} · {item.match.score}%</span></div>
      <p className="mt-2 text-xs text-slate-600">{item.match.reasons.join(" ")}</p>
      {item.match.missingRequiredSkills.length > 0 && <p className="mt-2 text-xs text-rose-700">Missing required: {item.match.missingRequiredSkills.join(", ")}</p>}
      {item.job.apply_url && <a href={item.job.apply_url} target="_blank" rel="noreferrer" className="mt-3 inline-block text-xs font-bold text-[#3157d5] underline">View application</a>}
    </div>)}</div>}
  </div>;
}
