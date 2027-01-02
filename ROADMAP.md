# Competition-Focused Roadmap

Status is updated only after implementation and verification.

## Phase 0 — Foundation
- [x] Establish repository and README
- [x] Add Next.js/TypeScript application shell
- [x] Add server-only Gemini client using the Alumnx gateway
- [x] Add health endpoint and request validation
- [x] Connect Supabase project and verify environment configuration
- [x] Install dependencies and pass CI typecheck, lint, unit tests and production build (latest develop head verified green on 2027-01-02)

## Phase 1 — Identity and data
- [x] Create PostgreSQL schema for profiles, conversations, messages, evidence, jobs, saved jobs, resumes and Knowledge Base
- [x] Enable pgvector and add 1536-dimensional embedding storage with HNSW index
- [x] Enable RLS on all application tables and add owner/public-read policies
- [x] Add bounded, SECURITY INVOKER vector-search RPC
- [x] Add Supabase SSR browser/server clients and session-refresh middleware
- [x] Add email/password sign-up, sign-in, callback and sign-out flows
- [x] Require authentication on the assistant API
- [x] Add candidate profile editor with validated owner-scoped updates
- [x] Record resume skill claims and supporting excerpts in the evidence ledger
- [x] Add deterministic job-match scoring with hard required-skill and experience eligibility gates
- [x] Add authenticated job-keyword MCP adapter for the approved search_jobs_by_keyword tool (live endpoint credentials/schema still require verification)
- [x] Add regression tests for job scoring and evidence-safety invariants
- [x] Add pgTAP cross-user isolation coverage for profiles, resumes, conversations, messages, evidence, saved jobs and resume-analysis locks (execution pending)
- [x] Verify private Storage object isolation with two synthetic authenticated users (transaction-rolled-back hosted SQL test; each user sees only their own object)
- [ ] Configure and test Auth email redirect URLs
- [x] Configure private resume Storage bucket and owner-scoped upload/download via authenticated server routes

## Phase 2 — Evidence retrieval
- [x] Add admin-only Knowledge Base ingestion workflow
- [x] Add page-aware chunking and source metadata
- [x] Add Gemini embedding generation with gemini-embedding-001 (1536 dimensions)
- [x] Ingest the two official Alumnx source documents and query published chunks with pgvector
- [x] Add similarity threshold, evidence-aware abstention and citation validation
- [x] Add grounded 8-query retrieval evaluation set and Recall@5/MRR runner (execution and measured metrics pending)

## Phase 3 — Career intelligence
- [x] Add PDF/DOCX extraction and explicit/inferred/not-mentioned profile analysis
- [x] Preserve candidate-edited profile fields during resume re-analysis with regression tests
- [x] Job keyword discovery adapter for approved Alumnx MCP tool (connection pending organiser endpoint/token)
- [x] Deterministic eligibility and job-match scoring for jobs already in Navigator database
- [x] Explainable score reasons and resume evidence ledger
- [x] Add explicit unavailable state when organiser Jobs MCP endpoint/token are not configured
- [x] Add bounded Jobs MCP retry/timeout handling (one retry for transient failures; 12-second per-attempt timeout; no retry for client errors)

## Phase 4 — Product quality
- [x] Add candidate dashboard, resume upload/profile and manual job evaluation flows
- [x] Persist private assistant conversations and restore the latest thread with bounded context for follow-up turns
- [ ] Complete responsive/accessibility review
- [x] Add conversation history selector and restore prior conversation text
- [x] Persist and restore evidence source cards for assistant messages (hosted Supabase schema applied and verified; synthetic RLS tests passed; authenticated app-flow testing pending)
- [x] Add authenticated, owner-scoped one-vote feedback for assistant answers (hosted Supabase table, grants, constraints and RLS policies applied and verified; synthetic RLS/duplicate tests passed; authenticated app-flow testing pending)
- [x] Add prompt-injection/evidence-safety and deterministic matching regression tests
- [x] Add focused regression coverage for valid, invalid, missing and malformed evidence citations
- [ ] Add full cross-user negative API and browser end-to-end tests
- [x] Enforce actual UTF-8 request-body size on the assistant API, including requests without Content-Length
- [x] Durable per-user API rate limiting (12 assistant/minute; 10 job-search/minute; atomic database counters)
- [x] Privacy-preserving assistant token usage ledger (model and input/output/total token counts when returned by provider; no billing-cost estimate)
- [ ] Accessibility and performance review

## Phase 5 — Submission readiness
- [x] Production environment configured (live health endpoint confirms app, Gemini and Supabase configuration)
- [ ] Full authenticated end-to-end smoke tests on deployed app (public homepage, login route and health endpoint verified; dashboard correctly protects unauthenticated users; real signed-in flows still need a test session)
- [x] Public repository documentation and setup guide (README reconciled with current implementation and limitations)
- [ ] Record demo script and rehearse 20-minute walkthrough
- [ ] Verify every claimed feature against the deployed build (remaining authenticated browser/API flows and live MCP; synthetic Storage isolation is verified)
