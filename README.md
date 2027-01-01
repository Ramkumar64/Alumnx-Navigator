# Alumnx Navigator

**Evidence-backed AI Career Intelligence Assistant**

Alumnx Navigator helps candidates understand their career profile, explore relevant opportunities, and receive explainable recommendations grounded in retrieved evidence and deterministic application logic.

## Product principles

- **Evidence before answers:** factual claims should be traceable to retrieved sources or tool results.
- **Abstain when evidence is insufficient:** explain what is missing instead of inventing an answer.
- **Code owns critical decisions:** job-match scoring, access control, validation, and usage accounting remain deterministic and testable.
- **Least-privilege data access:** candidate data is private and scoped to the authenticated user.
- **Human control:** the agent can discover and explain opportunities; it must not submit job applications.

## Stack

- Next.js + TypeScript.
- Supabase PostgreSQL, Auth, and pgvector.
- Gemini via the Alumnx-provided gateway.
- Alumnx Jobs MCP for approved job discovery.
- Vercel deployment.

## Implemented

- Application shell and server-side Gemini client.
- Supabase schema for profiles, conversations, messages, evidence ledger, jobs, saved jobs, resume metadata, Knowledge Base sources and chunks.
- pgvector 1536-dimensional embeddings and bounded similarity-search RPC.
- Row Level Security enabled across all application tables.
- Supabase SSR clients, session-refresh middleware, email/password authentication routes.
- Assistant API requires a verified signed-in user.

## Not yet complete

Knowledge Base ingestion, real embeddings, resume processing, job MCP integration, deterministic matching, cross-user negative tests, end-to-end tests, rate limiting and production hardening remain in progress. The schema is initialized, but no real candidate or Knowledge Base data has been imported.

## Setup

1. Copy .env.example to .env.local.
2. Set the Alumnx Gemini key and Supabase project URL/publishable (legacy anon) key.
3. Keep service-role credentials server-only. Never expose them in NEXT_PUBLIC variables or commit them.
4. Configure the Supabase Auth Site URL and redirect allow-list for the deployed domain.
5. Run npm install, npm run typecheck, npm run lint, and npm run build.

The Supabase bootstrap schema reference is in supabase/schema.sql. See ARCHITECTURE.md, ROADMAP.md, and SECURITY.md.

The Alumnx Gemini gateway logs requests and responses for organisers. Use synthetic or non-confidential test data during development.
