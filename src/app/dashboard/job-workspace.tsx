"use client";

import { useState } from "react";

type Match = {
  job: { id: string; title: string; company: string; location: string | null; apply_url: string | null };
  match: { eligibilityStatus: "eligible" | "needs_review" | "ineligible"; score: number; matchedRequiredSkills: string[]; missingRequiredSkills: string[]; matchedPreferredSkills: string[]; reasons: string[]; breakdown: { requiredSkills: number; preferredSkills: number; experience: number; location: number } };
};
type ManualResult = { job: { title: string; company: string; location: string; applyUrl: string | null; detectedRequirements: { required: string[]; preferred: string[] } }; match: Match["match"] };

export function JobWorkspace() {
  const [keyword,setKeyword]=useState("");
  const [locations,setLocations]=useState("Chennai, Bengaluru, Hyderabad, Pune, Remote");
  const [matches,setMatches]=useState<Match[]>([]);
  const [searchResult,setSearchResult]=useState<unknown>(null);
  const [message,setMessage]=useState("");
  const [busy,setBusy]=useState<"search"|"match"|"manual"|null>(null);
  const [manual,setManual]=useState({title:"",company:"",location:"Chennai",description:"",applyUrl:"",experienceMin:"",experienceMax:""});
  const [manualResult,setManualResult]=useState<ManualResult|null>(null);

  async function searchJobs(event:React.FormEvent<HTMLFormElement>) {
    event.preventDefault();setBusy("search");setMessage("");
    try {
      const response=await fetch("/api/jobs/search",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({keyword})});
      const data=await response.json();
      if(!response.ok) throw new Error(data.error??"Job search failed.");
      setSearchResult(data.result??data);
      setMessage("Alumnx job search returned a response. Review the returned data below.");
      setMatches([]);
    } catch(error) {
      setMessage(error instanceof Error?error.message:"Job search failed.");
    } finally {setBusy(null);}
  }

  async function loadMatches() {
    setBusy("match");setMessage("");setMatches([]);
    try {
      const preferredLocations=locations.split(",").map(value=>value.trim()).filter(Boolean);
      const response=await fetch("/api/matches",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({preferredLocations})});
      const data=await response.json();
      if(!response.ok) throw new Error(data.error??"Could not calculate matches.");
      setMatches(data.matches??[]);
      if(!data.matches?.length) setMessage("No active jobs are stored yet. You can evaluate a job description manually below.");
    } catch(error) {setMessage(error instanceof Error?error.message:"Could not calculate matches.");}
    finally {setBusy(null);}
  }

  async function evaluateManual(event:React.FormEvent<HTMLFormElement>) {
    event.preventDefault();setBusy("manual");setMessage("");setManualResult(null);
    const payload={title:manual.title,company:manual.company,location:manual.location,description:manual.description,applyUrl:manual.applyUrl||undefined,experienceMin:manual.experienceMin===""?null:Number(manual.experienceMin),experienceMax:manual.experienceMax===""?null:Number(manual.experienceMax)};
    try {
      const response=await fetch("/api/matches/manual",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(payload)});
      const data=await response.json();
      if(!response.ok) throw new Error(data.error??"Could not evaluate this job.");
      setManualResult(data);
    } catch(error) {setMessage(error instanceof Error?error.message:"Could not evaluate this job.");}
    finally {setBusy(null);}
  }

  const statusClass=(status:string)=>status==="eligible"?"bg-emerald-50 text-emerald-700":status==="ineligible"?"bg-rose-50 text-rose-700":"bg-amber-50 text-amber-700";
  function ResultCard({title,company,location,applyUrl,match}: {title:string;company:string;location:string|null;applyUrl:string|null;match:Match["match"]}) {
    return <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
      <div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="font-bold">{title}</h3><p className="text-sm text-slate-600">{company}{location? ` · ${location}`:""}</p></div><span className={`rounded-full px-3 py-1 text-xs font-bold ${statusClass(match.eligibilityStatus)}`}>{match.eligibilityStatus.replace("_"," ")} · {match.score}%</span></div>
      <div className="mt-3 grid gap-2 sm:grid-cols-2"><div className="rounded-lg bg-white p-3"><p className="text-xs font-bold text-emerald-700">Matched required skills</p><p className="mt-1 text-xs text-slate-600">{match.matchedRequiredSkills.length?match.matchedRequiredSkills.join(", "):"None detected"}</p></div><div className="rounded-lg bg-white p-3"><p className="text-xs font-bold text-rose-700">Missing required skills</p><p className="mt-1 text-xs text-slate-600">{match.missingRequiredSkills.length?match.missingRequiredSkills.join(", "):"None detected"}</p></div><div className="rounded-lg bg-white p-3 sm:col-span-2"><p className="text-xs font-bold text-blue-700">Matched preferred skills</p><p className="mt-1 text-xs text-slate-600">{match.matchedPreferredSkills.length?match.matchedPreferredSkills.join(", "):"No preferred skills matched"}</p></div></div>
      <div className="mt-3 rounded-lg bg-white p-3"><p className="text-xs font-bold text-slate-700">Score breakdown</p><div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-2 text-xs text-slate-600"><p>Required skills (55% weight) <strong className="float-right text-slate-800">{match.breakdown.requiredSkills}%</strong></p><p>Preferred skills (15% weight) <strong className="float-right text-slate-800">{match.breakdown.preferredSkills}%</strong></p><p>Experience (20% weight) <strong className="float-right text-slate-800">{match.breakdown.experience}%</strong></p><p>Location (10% weight) <strong className="float-right text-slate-800">{match.breakdown.location}%</strong></p></div></div>
      <ul className="mt-3 list-disc space-y-1 pl-5 text-xs leading-5 text-slate-600">{match.reasons.map((reason,index)=><li key={index}>{reason}</li>)}</ul>
      {applyUrl&&<a href={applyUrl} target="_blank" rel="noreferrer" className="mt-3 inline-block text-xs font-bold text-[#3157d5] underline">Open application</a>}
    </div>;
  }

  return <div>
    <p className="text-xs font-bold tracking-widest text-[#3157d5]">CAREER OPPORTUNITIES</p>
    <h2 className="mt-2 text-xl font-bold">Find roles and evaluate fit</h2>
    <div className="mt-4 rounded-xl bg-slate-50 p-4">
      <p className="text-sm font-semibold">Alumnx job search</p>
      <form onSubmit={searchJobs} className="mt-3 flex flex-col gap-3 sm:flex-row">
        <input value={keyword} onChange={event=>setKeyword(event.target.value)} minLength={2} maxLength={120} required placeholder="Search role, e.g. AI Engineer" className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm"/>
        <button disabled={busy!==null} className="rounded-xl bg-[#3157d5] px-5 py-3 text-sm font-bold text-white disabled:opacity-50">{busy==="search"?"Searching…":"Search Alumnx jobs"}</button>
      </form>
      <p className="mt-2 text-xs text-slate-500">Requires an organiser-provided Jobs MCP endpoint and token. This integration is optional and is not replaced with invented job listings.</p>
    </div>
    {searchResult!==null&&<pre className="mt-3 max-h-72 overflow-auto whitespace-pre-wrap break-words rounded-xl bg-slate-900 p-4 text-xs leading-5 text-slate-100">{JSON.stringify(searchResult,null,2)}</pre>}
    <div className="mt-5 border-t border-slate-100 pt-5">
      <label className="grid gap-1 text-sm font-semibold text-slate-700">Preferred locations<input value={locations} onChange={event=>setLocations(event.target.value)} className="rounded-xl border border-slate-200 px-4 py-3 font-normal"/></label>
      <button onClick={loadMatches} disabled={busy!==null} className="mt-3 rounded-xl border border-slate-300 px-5 py-3 text-sm font-bold disabled:opacity-50">{busy==="match"?"Scoring…":"Score stored jobs against my profile"}</button>
    </div>
    <div className="mt-6 border-t border-slate-100 pt-5">
      <p className="text-sm font-bold">Evaluate any job description</p>
      <p className="mt-1 text-xs leading-5 text-slate-500">Paste a job description to compare its detected skills with your explicit profile evidence. Nothing is saved or submitted to an employer.</p>
      <form onSubmit={evaluateManual} className="mt-3 grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1 text-xs font-semibold text-slate-700">Job title<input required minLength={2} maxLength={160} value={manual.title} onChange={e=>setManual({...manual,title:e.target.value})} className="rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-normal"/></label>
        <label className="grid gap-1 text-xs font-semibold text-slate-700">Company<input required value={manual.company} onChange={e=>setManual({...manual,company:e.target.value})} maxLength={160} className="rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-normal"/></label>
        <label className="grid gap-1 text-xs font-semibold text-slate-700">Location<input value={manual.location} onChange={e=>setManual({...manual,location:e.target.value})} maxLength={160} className="rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-normal"/></label>
        <label className="grid gap-1 text-xs font-semibold text-slate-700">Application URL (optional)<input type="url" value={manual.applyUrl} onChange={e=>setManual({...manual,applyUrl:e.target.value})} placeholder="https://" className="rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-normal"/></label>
        <label className="grid gap-1 text-xs font-semibold text-slate-700">Minimum experience (years)<input type="number" min="0" max="60" step="0.5" value={manual.experienceMin} onChange={e=>setManual({...manual,experienceMin:e.target.value})} className="rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-normal"/></label>
        <label className="grid gap-1 text-xs font-semibold text-slate-700">Maximum experience (years)<input type="number" min="0" max="60" step="0.5" value={manual.experienceMax} onChange={e=>setManual({...manual,experienceMax:e.target.value})} className="rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-normal"/></label>
        <label className="grid gap-1 text-xs font-semibold text-slate-700 sm:col-span-2">Full job description<textarea required minLength={30} maxLength={12000} rows={7} value={manual.description} onChange={e=>setManual({...manual,description:e.target.value})} placeholder="Paste the complete job description here…" className="rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-normal"/></label>
        <button disabled={busy!==null} className="rounded-xl bg-[#3157d5] px-5 py-3 text-sm font-bold text-white disabled:opacity-50 sm:col-span-2">{busy==="manual"?"Evaluating…":"Evaluate job against my profile"}</button>
      </form>
    </div>
    {message&&<p role="status" className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">{message}</p>}
    {manualResult&&<div className="mt-4"><p className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">Manual evaluation · required: {manualResult.job.detectedRequirements.required.join(", ")||"None detected"} · preferred: {manualResult.job.detectedRequirements.preferred.join(", ")||"None detected"}</p><ResultCard title={manualResult.job.title} company={manualResult.job.company} location={manualResult.job.location} applyUrl={manualResult.job.applyUrl} match={manualResult.match}/><p className="mt-2 text-[11px] text-slate-500">Skill classification is heuristic: neutral mentions default to required, while preferred wording is detected from the same sentence. Review both lists and the score before making a decision.</p></div>}
    {matches.length>0&&<div className="mt-4 grid gap-3">{matches.map(item=><ResultCard key={item.job.id} title={item.job.title} company={item.job.company} location={item.job.location} applyUrl={item.job.apply_url} match={item.match}/>)}</div>}
  </div>;
}
