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

- Supabase SSR authentication and authenticated dashboard.
- Private PDF/DOCX resume upload with per-user storage paths, size/type validation and text extraction. Scanned/image-only PDFs are intentionally unsupported.
- Structured Gemini resume extraction with evidence excerpts and explicit/inferred skill separation.
- SHA-256 source-text hashing and per-resume analysis cache to avoid repeat model calls for unchanged uploads.
- Database-backed resume-analysis claim with expiry to prevent concurrent duplicate model calls; RLS restricts claim records to their owner.
- Evidence-ledger writes check existing claims for the same resume before inserting.
- Resume extraction uses an atomic conditional claim to prevent duplicate concurrent processing; text normalization is bounded and regression-tested.
- Profile edits preserve the original resume-analysis evidence instead of overwriting hidden analysis fields.
- Resume re-analysis preserves candidate-edited name, headline, location and experience summary; explicit resume skills are merged without promoting inferred skills into confirmed matching skills. Regression tests cover both preservation and initial profile population.
- Official Alumnx company/program and FDE Talent Hunt participant-guide PDFs have been ingested into the Knowledge Base (29 page-aware chunks across the two sources).
- Gemini query embeddings and pgvector retrieval return source title, section, page, similarity and citation IDs; the assistant abstains from Alumnx-specific claims when retrieval provides no evidence.
- Assistant evidence citations are checked against the retrieved evidence set; invalid citation indices are removed and covered by regression tests. Source cards link to the original official document when a URL is available in the current response.
- Manual job-description evaluation distinguishes required and preferred skills and exposes a weighted score breakdown; it does not claim the job listing is independently verified.
- Deterministic weighted job matching with explicit eligible / needs-review / ineligible outcomes and regression tests.
- Alumnx keyword-search MCP adapter using the approved search tool name, behind an authenticated API route. Live MCP connectivity still requires the organiser-provided endpoint and token.
- GitHub Actions CI for typecheck, lint, tests and production build.

## Security tests

A pgTAP suite at `supabase/tests/navigator_user_isolation.test.sql` exercises cross-user read, update, delete, insert and ownership-transfer protections for candidate profiles, resume metadata, conversations, messages, evidence ledger, saved jobs and resume-analysis locks. It uses synthetic identities and rolls back its fixture data.

Run it against a local Supabase stack after applying migrations:

```bash
supabase start
supabase test db
```

The pgTAP suite is separate from the Node.js CI suite. Its execution against a local stack and the private Storage object policy still need end-to-end verification.

## Remaining work and integration limits

- Live Jobs MCP endpoint/schema verification and normalized job ingestion are pending; search results are not yet automatically imported into the jobs table.
- Knowledge Base ingestion, embedding generation and retrieval are implemented for the two official source documents; a measured retrieval-quality evaluation set and relevance tuning remain outstanding. Historical conversation restoration currently restores message text, not the original source cards.
- Cross-user pgTAP execution, Storage object access tests, full browser end-to-end tests, durable request rate limiting/usage accounting, conversation feedback persistence, historical source-card restoration, deployed production smoke tests and end-to-end verification remain outstanding.
- No job applications are submitted by the agent.
- The product must not present resume extraction as independent verification or infer missing candidate facts.

## Setup

1. Copy .env.example to .env.local.
2. Set the Alumnx Gemini key and Supabase project URL/publishable (legacy anon) key.
3. Keep service-role credentials server-only. Never expose them in NEXT_PUBLIC variables or commit them.
4. Configure the Supabase Auth Site URL and redirect allow-list for the deployed domain.
5. Run npm install, npm run typecheck, npm run lint, npm test, and npm run build.

The Supabase bootstrap schema reference is in supabase/schema.sql. See ARCHITECTURE.md, ROADMAP.md, and SECURITY.md.

The Alumnx Gemini gateway logs requests and responses for organisers. Use synthetic or non-confidential test data during development.
