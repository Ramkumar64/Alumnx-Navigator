"use client";

import { FormEvent, ReactNode, useEffect, useState } from "react";

type Source = { id: string; title: string; section: string; page: number | null; url: string | null; similarity: number };
type Message = { id?: string; role: "user" | "assistant"; content: string; sources?: Source[]; evidenceSufficient?: boolean; feedback?: -1 | 1 | null };

const starters = [
  "What does the FDE Talent Hunt participant guide say about the submission requirements?",
  "Summarise Alumnx AI Labs and its programme from the official overview.",
  "What information is missing from the documents that I should confirm with the organisers?",
];

function renderInline(text: string): ReactNode[] {
  const pattern = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|\[[^\]]+\]\(https?:\/\/[^)]+\))/g;
  return text.split(pattern).filter(Boolean).map((part, index) => {
    if (part.startsWith("**") && part.endsWith("**")) return <strong key={index}>{part.slice(2, -2)}</strong>;
    if (part.startsWith("*") && part.endsWith("*")) return <em key={index}>{part.slice(1, -1)}</em>;
    if (part.startsWith("`") && part.endsWith("`")) return <code key={index} className="rounded bg-slate-100 px-1 py-0.5 text-[.9em]">{part.slice(1, -1)}</code>;
    const link = part.match(/^\[([^\]]+)\]\((https?:\/\/[^)]+)\)$/);
    if (link) return <a key={index} href={link[2]} target="_blank" rel="noreferrer" className="font-semibold text-[#3157d5] underline underline-offset-2">{link[1]}</a>;
    return part;
  });
}
function MessageBody({ content }: { content: string }) {
  const lines = content.replace(/\\([*#_:\[\]\-])/g, "$1").replace(/&#x20;/g, " ").split(/\r?\n/);
  const blocks: ReactNode[] = [];
  let list: string[] = [];
  const flush = () => {
    if (list.length) {
      blocks.push(<ul key={blocks.length} className="my-2 list-disc space-y-1 pl-5">{list.map((item, index) => <li key={index}>{renderInline(item)}</li>)}</ul>);
      list = [];
    }
  };
  lines.forEach((raw, index) => {
    const line = raw.trim();
    if (!line) { flush(); return; }
    const heading = line.match(/^#{1,3}\s+(.+)$/);
    const bullet = line.match(/^(?:[-*]\s+|\d+\.\s+)(.+)$/);
    if (bullet) { list.push(bullet[1]); return; }
    flush();
    if (heading) blocks.push(<h3 key={index} className="mb-1 mt-3 font-bold text-slate-900">{renderInline(heading[1])}</h3>);
    else blocks.push(<p key={index} className="my-1">{renderInline(line)}</p>);
  });
  flush();
  return <div className="text-sm leading-6">{blocks}</div>;
}
export function CareerAssistant() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [conversationId, setConversationId] = useState("");
  const [conversations, setConversations] = useState<{ id: string; title: string | null; updated_at: string }[]>([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/conversations").then(async response => {
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Conversation history could not be loaded.");
      return data;
    }).then(data => {
      if (!active) return;
      const available = Array.isArray(data.conversations) ? data.conversations : [];
      setConversations(available);
      if (!available.length) return;
      const latest = available[0];
      setConversationId(latest.id);
      setMessages((data.messages ?? []).filter((item: { conversation_id: string }) => item.conversation_id === latest.id).map((item: { id: string; role: "user" | "assistant"; content: string; sources?: Source[] | null; evidence_sufficient?: boolean; feedback?: -1 | 1 | null }) => ({ id: item.id, role: item.role, content: item.content, sources: item.role === "assistant" && Array.isArray(item.sources) ? item.sources : [], evidenceSufficient: item.role === "assistant" && Boolean(item.evidence_sufficient), feedback: item.feedback ?? null })));
    }).catch(cause => { if (active) setError(cause instanceof Error ? cause.message : "Conversation history could not be loaded."); }).finally(() => { if (active) setHistoryLoading(false); });
    return () => { active = false; };
  }, []);
  async function sendMessage(value: string) {
    const message = value.trim();
    if (!message || busy) return;
    setMessages(current => [...current, { role: "user", content: message }]);
    setInput("");
    setError("");
    setBusy(true);
    try {
      const response = await fetch("/api/assistant", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ message, conversationId: conversationId || undefined }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "The assistant could not answer.");
      if (typeof data.conversationId === "string") {
        setConversationId(data.conversationId);
        setConversations(current => current.some(item => item.id === data.conversationId) ? current : [{ id: data.conversationId, title: message.slice(0, 80), updated_at: new Date().toISOString() }, ...current].slice(0, 20));
      }
      setMessages(current => [...current, {
        role: "assistant",
        content: data.answer ?? "I could not generate a response. Please try again.",
        sources: Array.isArray(data.sources) ? data.sources : [],
        evidenceSufficient: Boolean(data.evidenceSufficient),
      }]);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The assistant is temporarily unavailable.");
    } finally {
      setBusy(false);
    }
  }

  async function submitFeedback(messageId: string, rating: -1 | 1) {
    setError("");
    try {
      const response = await fetch(`/api/messages/${messageId}/feedback`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ rating }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Feedback could not be saved.");
      setMessages(current => current.map(item => item.id === messageId ? { ...item, feedback: rating } : item));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Feedback could not be saved.");
    }
  }

  function selectConversation(nextId: string) {
    const selected = conversations.find(item => item.id === nextId);
    if (!selected || busy) return;
    setConversationId(selected.id);
    setError("");
    void fetch("/api/conversations").then(async response => {
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Could not load this conversation.");
      setMessages((data.messages ?? []).filter((item: { conversation_id: string }) => item.conversation_id === selected.id).map((item: { id: string; role: "user" | "assistant"; content: string; sources?: Source[] | null; evidence_sufficient?: boolean; feedback?: -1 | 1 | null }) => ({ id: item.id, role: item.role, content: item.content, sources: item.role === "assistant" && Array.isArray(item.sources) ? item.sources : [], evidenceSufficient: item.role === "assistant" && Boolean(item.evidence_sufficient), feedback: item.feedback ?? null })));
    }).catch(cause => setError(cause instanceof Error ? cause.message : "Could not load this conversation."));
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void sendMessage(input);
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 md:p-6" aria-labelledby="career-assistant-title">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold tracking-[.16em] text-[#3157d5]">EVIDENCE-BACKED AI</p>
          <h2 id="career-assistant-title" className="mt-2 text-xl font-bold">Ask Navigator</h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">Ask about Alumnx, the FDE Talent Hunt, or your career direction. Alumnx-specific answers use the published Knowledge Base and show their sources.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {conversations.length > 0 && <label className="sr-only" htmlFor="navigator-conversation">Conversation history</label>}
          {conversations.length > 0 && <select id="navigator-conversation" value={conversationId} onChange={event => selectConversation(event.target.value)} disabled={busy || historyLoading} className="max-w-[220px] rounded-full border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700"><option value="" disabled>Conversation history</option>{conversations.map(item => <option key={item.id} value={item.id}>{item.title?.trim() || "Navigator conversation"}</option>)}</select>}
          <button type="button" onClick={() => { setConversationId(""); setMessages([]); setError(""); }} disabled={busy || historyLoading} className="rounded-full border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">New chat</button>
          <span className="rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700">Source-aware</span>
        </div>
      </div>
      {messages.length === 0 ? (
        <div className="mt-5 grid gap-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Try asking</p>
          {starters.map(prompt => <button key={prompt} type="button" disabled={busy} onClick={() => void sendMessage(prompt)} className="rounded-xl border border-slate-200 px-4 py-3 text-left text-sm text-slate-700 transition hover:border-[#3157d5] hover:bg-blue-50 disabled:opacity-50">{prompt}</button>)}
        </div>
      ) : (
        <div className="mt-5 max-h-[560px] space-y-4 overflow-y-auto rounded-xl bg-slate-50 p-3 sm:p-4" aria-live="polite">
          {messages.map((message, index) => (
            <div key={index} className={message.role === "user" ? "ml-6 rounded-2xl rounded-br-sm bg-[#3157d5] p-4 text-white" : "mr-3 rounded-2xl rounded-bl-sm border border-slate-200 bg-white p-4"}>
              <p className="mb-2 text-[10px] font-bold uppercase tracking-widest opacity-70">{message.role === "user" ? "You" : "Navigator"}</p>
              {message.role === "user" ? <p className="whitespace-pre-wrap break-words text-sm leading-6">{message.content}</p> : <MessageBody content={message.content} />}
              {message.role === "assistant" && message.id && (
                <div className="mt-3 flex items-center gap-2" aria-label="Rate this answer">
                  <span className="mr-1 text-xs text-slate-500">Was this helpful?</span>
                  <button type="button" onClick={() => void submitFeedback(message.id!, 1)} disabled={message.feedback !== null && message.feedback !== undefined} aria-label="Helpful answer" aria-pressed={message.feedback === 1} className={`rounded-lg border px-3 py-1.5 text-xs font-semibold disabled:cursor-default ${message.feedback === 1 ? "border-emerald-300 bg-emerald-50 text-emerald-700" : "border-slate-200 text-slate-600 hover:bg-slate-50"}`}>👍 Yes</button>
                  <button type="button" onClick={() => void submitFeedback(message.id!, -1)} disabled={message.feedback !== null && message.feedback !== undefined} aria-label="Not helpful answer" aria-pressed={message.feedback === -1} className={`rounded-lg border px-3 py-1.5 text-xs font-semibold disabled:cursor-default ${message.feedback === -1 ? "border-rose-300 bg-rose-50 text-rose-700" : "border-slate-200 text-slate-600 hover:bg-slate-50"}`}>👎 No</button>
                  {message.feedback !== null && message.feedback !== undefined && <span className="text-xs text-slate-500">Thanks for your feedback.</span>}
                </div>
              )}
              {message.role === "assistant" && (
                <div className="mt-4 border-t border-slate-100 pt-3">
                  {message.evidenceSufficient && message.sources?.length ? (
                    <>
                      <p className="mb-2 text-xs font-bold text-emerald-700">Retrieved evidence</p>
                      <div className="grid gap-2">
                        {message.sources.map(source => (
                          <div key={source.id} className="rounded-lg bg-slate-50 p-3 text-xs">
                            <p className="font-bold text-slate-800">[{source.id}] {source.title}</p>
                            {source.section && <p className="mt-1 text-slate-600">{source.section}</p>}
                            {source.page !== null && <p className="mt-1 text-slate-500">Page {source.page}</p>}
                            {source.url && <a href={source.url} target="_blank" rel="noreferrer" className="mt-2 inline-block font-semibold text-[#3157d5] underline underline-offset-2">Open official source</a>}
                          </div>
                        ))}
                      </div>
                    </>
                  ) : <p className="text-xs leading-5 text-amber-700">No sufficiently relevant Alumnx document evidence was retrieved for this answer. Treat any general guidance as separate from official Alumnx information.</p>}
                </div>
              )}
            </div>
          ))}
          {busy && <div className="mr-8 rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-500">Navigator is checking the evidence and preparing an answer…</div>}
        </div>
      )}
      {error && <p role="alert" className="mt-3 rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
      <form onSubmit={submit} className="mt-4 flex flex-col gap-2 sm:flex-row">
        <label className="sr-only" htmlFor="navigator-question">Your question</label>
        <textarea id="navigator-question" value={input} onChange={event => setInput(event.target.value)} maxLength={4000} rows={2} placeholder="Ask Navigator a question…" className="min-h-12 min-w-0 flex-1 resize-y rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-[#3157d5] focus:ring-2 focus:ring-blue-100" />
        <button type="submit" disabled={busy || historyLoading || !input.trim()} className="rounded-xl bg-[#3157d5] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#2447bb] disabled:cursor-not-allowed disabled:opacity-50">{historyLoading ? "Loading…" : busy ? "Thinking…" : "Ask Navigator"}</button>
      </form>
      <p className="mt-2 text-xs text-slate-500">Navigator distinguishes retrieved official evidence from general guidance. Do not use it as a substitute for organiser confirmation.</p>
    </section>
  );
}
