"use client";

import { useState } from "react";

export function ResumeUpload() {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);

  async function submit(formData: FormData) {
    setBusy(true);
    setMessage("");
    setSuccess(false);
    try {
      const response = await fetch("/api/resumes", { method: "POST", body: formData });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Upload failed.");
      setMessage(`Uploaded ${result.resume.original_filename}. Extracting readable text…`);
      const processResponse = await fetch(`/api/resumes/${result.resume.id}/process`, { method: "POST" });
      const processResult = await processResponse.json();
      if (!processResponse.ok) throw new Error(processResult.error ?? "Resume text extraction failed.");
      setMessage("Resume text extracted. Building your evidence-backed candidate profile…");
      const analysisResponse = await fetch(`/api/resumes/${result.resume.id}/analyse`, { method: "POST" });
      const analysisResult = await analysisResponse.json();
      if (!analysisResponse.ok) throw new Error(analysisResult.error ?? "Profile analysis failed.");
      setSuccess(true);
      setMessage(`Resume processed and profile created. ${analysisResult.analysis.skills.length} skills were identified with supporting evidence.`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Upload failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form action={submit} className="mt-5">
      <label htmlFor="resume" className="block text-sm font-semibold text-slate-700">Resume file</label>
      <input id="resume" name="resume" type="file" accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" required disabled={busy} className="mt-2 block w-full rounded-xl border border-slate-200 bg-white p-3 text-sm file:mr-4 file:rounded-lg file:border-0 file:bg-blue-50 file:px-3 file:py-2 file:font-semibold file:text-blue-700" />
      <button type="submit" disabled={busy} className="mt-3 rounded-full bg-[#3157d5] px-5 py-2.5 text-sm font-bold text-white disabled:opacity-60">{busy ? "Uploading…" : "Upload resume"}</button>
      {message && <p role="status" className={`mt-3 text-sm ${success ? "text-emerald-700" : "text-rose-700"}`}>{message}</p>}
      <p className="mt-2 text-xs text-slate-500">PDF or DOCX · Maximum 10 MB · Private to your account</p>
    </form>
  );
}
