# Competition-Focused Roadmap

Status is updated only after implementation and verification.

## Phase 0 — Foundation
- [x] Establish repository and README
- [x] Add Next.js/TypeScript application shell
- [x] Add server-only Gemini client using the Alumnx gateway
- [x] Add health endpoint and request validation
- [ ] Install dependencies and run build/type checks
- [ ] Connect Supabase project and verify environment configuration

## Phase 1 — Identity and data
- [ ] Supabase SSR authentication
- [ ] User-scoped candidate profile and conversation schema
- [ ] RLS policies and negative cross-user access tests
- [ ] Private resume storage and signed access

## Phase 2 — Evidence retrieval
- [ ] Admin-only Knowledge Base ingestion
- [ ] Heading-aware chunking and source metadata
- [ ] Gemini embedding generation with gemini-embedding-001
- [ ] pgvector similarity search
- [ ] Evidence relevance/sufficiency checks and abstention
- [ ] Retrieval evaluation set and metrics

## Phase 3 — Career intelligence
- [ ] Resume extraction with explicit/inferred/not-provided distinctions
- [ ] Job discovery through approved Alumnx MCP tools
- [ ] Deterministic eligibility and job-match scoring
- [ ] Explainable recommendations with evidence ledger
- [ ] Tool failure and stale-result handling

## Phase 4 — Product quality
- [ ] Complete candidate dashboard and responsive UX
- [ ] Conversation history and feedback
- [ ] Security, prompt-injection and regression tests
- [ ] Usage/cost tracking and rate limiting
- [ ] Accessibility and performance review

## Phase 5 — Submission readiness
- [ ] Production environment configured
- [ ] End-to-end smoke tests on deployed app
- [ ] Public repository documentation and setup guide
- [ ] Record demo script and rehearse 20-minute walkthrough
- [ ] Verify every claimed feature against the deployed build
