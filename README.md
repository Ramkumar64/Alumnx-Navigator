# Alumnx Navigator

**Evidence-backed AI Career Intelligence Assistant**

Alumnx Navigator helps candidates understand their career profile, analyse resumes, explore relevant opportunities, and receive explainable guidance grounded in retrieved evidence and deterministic application logic.

## Product principles

- **Evidence before answers:** factual claims should be traceable to retrieved sources or tool results.
- **Abstain when evidence is insufficient:** explain what is missing instead of inventing an answer.
- **Code owns critical decisions:** job-match scoring, access control, validation, and rate limiting remain deterministic.
- **Least-privilege data access:** candidate data is private and scoped to the authenticated user.
- **Human control:** the agent can discover and explain opportunities; it does not submit job applications.

## Stack

- Next.js 15, React 19, and TypeScript.
- Supabase PostgreSQL, Auth, Storage, and pgvector.
- Gemini through the Alumnx-provided gateway.
- Alumnx Jobs MCP adapter for the approved job-search tool.
- Vercel deployment and GitHub Actions CI.

## Implemented capabilities

### Identity and candidate workspace
- Supabase SSR email/password sign-up, sign-in, callback, and sign-out.
- Authenticated candidate dashboard and profile editing.
- Owner-scoped PostgreSQL policies and private resume Storage routes.

### Resume intelligence
- Private PDF/DOCX upload with type and size validation, extraction, and bounded text normalization. Scanned/image-only PDFs are not supported.
- Structured Gemini resume analysis with evidence excerpts and explicit/inferred/not-mentioned skill classification.
- SHA-256 analysis caching and an atomic database claim to avoid duplicate concurrent processing.
- Re-analysis preserves candidate-edited profile fields and does not promote inferred skills into confirmed matching skills.

### Evidence-backed assistant
- Two official Alumnx documents ingested into a page-aware Knowledge Base (29 published chunks).
- Gemini query embeddings and pgvector retrieval with source, page, section, and similarity metadata.
- Evidence sufficiency checks, abstention when Alumnx-specific evidence is missing, and citation validation.
- Conversation persistence, bounded prior context, history selection, and restoration of saved evidence source cards.
- Authenticated one-vote-per-answer feedback with owner-scoped RLS.

### Job intelligence
- Manual job-description evaluation with required/preferred skill distinction and a transparent score breakdown.
- Deterministic weighted job matching with eligible / needs-review / ineligible outcomes.
- Authenticated adapter for the approved `search_jobs_by_keyword` Alumnx Jobs MCP tool. Live connectivity requires the organiser's personal endpoint/token and confirmed tool schema. Search results are not yet automatically normalized into the jobs table.

### Reliability and usage controls
- UTF-8 request-body size validation.
- Database-backed per-user limits: 12 assistant requests/minute and 10 job-search requests/minute. The limit is atomic and fails closed if the database protection service is unavailable.
- Privacy-preserving AI usage events record model and token counts when Gemini returns usage metadata. Prompts and completions are not stored in the usage ledger. Token tracking is not a billing-grade cost estimate.
- GitHub Actions checks typecheck, lint, unit tests, and production build.

## Database and security

Timestamped migrations are in `supabase/migrations`. The live Supabase project has the evidence-source, feedback, rate-limit, and usage-ledger schema applied.

- Candidate records are owner-scoped through RLS.
- Rate-limit rows are protected by owner-scoped RLS. A database trigger permits only current-window bucket creation and monotonic counter increments, while the SECURITY INVOKER RPC enforces the fixed per-action thresholds. Callers cannot lower counters or write future buckets.
- Feedback permits one immutable vote per user per assistant message.
- Usage events allow owner-scoped select/insert only.
- Synthetic hosted SQL checks verified the rate-limit threshold behavior, feedback ownership isolation, duplicate-vote rejection, and two-user private-resume Storage read isolation (each test user saw only their own synthetic object). These are database-level checks, not a substitute for authenticated browser E2E tests.

## Validation status and known limitations

- Production deployment is live at https://alumnx-navigator.vercel.app.
- Production GitHub Actions for the release merge passed; the health endpoint reports application, Gemini configuration, and Supabase configuration as available.
- Public homepage and login route were smoke-tested. Dashboard correctly requires an authenticated session.
- Full authenticated browser/API E2E coverage with two real authenticated test accounts remains outstanding. Private-resume Storage owner isolation has additionally been verified with two synthetic users and transaction-rolled-back Storage objects.
- A grounded 8-query Knowledge Base retrieval evaluation set and Recall@5/MRR runner are available at `evals/knowledge-retrieval.json` and `scripts/evaluate-knowledge-retrieval.mjs`. Run `npm run eval:retrieval` with `GEMINI_FDE_TALENT_HUNT_KEY`, `NEXT_PUBLIC_SUPABASE_URL`, and `SUPABASE_SERVICE_ROLE_KEY` in a trusted environment; measured results and broader relevance tuning remain outstanding. A public production smoke suite is available as `npm run smoke:production` and checks health, login, and anonymous API rejection. The current corpus is limited to the two official documents and 29 chunks.
- Auth email redirect allow-list and leaked-password protection require final dashboard-level verification/configuration.
- Live Jobs MCP calls cannot be verified until the organiser provides the personal MCP endpoint/token and schema.
- Responsive/accessibility and performance reviews remain outstanding.
- No job applications are submitted by the agent.

## Local setup

1. Copy `.env.example` to `.env.local`.
2. Configure the Gemini gateway key and Supabase URL/anon key.
3. Keep service-role credentials server-only; never use `NEXT_PUBLIC_` for secrets or commit credentials.
4. Configure Supabase Auth Site URL and redirect allow-list for the deployed domain.
5. Install dependencies and run checks:

```bash
npm install
npm run typecheck
npm run lint
npm test
npm run build
```

The database bootstrap reference is `supabase/schema.sql`; apply timestamped migrations in order. See `ARCHITECTURE.md`, `ROADMAP.md`, and `SECURITY.md`.

Use synthetic or non-confidential data during development and demos. The Alumnx Gemini gateway may log requests and responses for organiser observability.
