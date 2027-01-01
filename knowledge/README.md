# Official Knowledge Base ingestion

This folder is intentionally excluded from Git. The organiser's PDFs should not be committed with application source.

## One-time setup

Copy the two PDFs into `knowledge/sources/` and rename them exactly:

- `Alumnx-AI-Labs-Overview.pdf`
- `Alumnx-FDE-Talent-Hunt-Participant-Guide.pdf`

Create/update your local `.env.local` (never commit it) with:

```dotenv
GEMINI_FDE_TALENT_HUNT_KEY=your-organiser-issued-key
NEXT_PUBLIC_SUPABASE_URL=your-project-url
SUPABASE_SERVICE_ROLE_KEY=your-server-only-service-role-key
```

Run from the repository root:

```bash
node scripts/ingest-official-knowledge.mjs
```

The script uses the organiser's required Gemini gateway and `gemini-embedding-001` at 1,536 dimensions. It batches up to 100 page-aware chunks per embedding call, creates draft sources first, and publishes a source only after all its chunks are stored. Re-running skips an identical already-published PDF by SHA-256 checksum.

Do not upload resumes, personal information, API keys, or confidential material. The organiser logs Gemini requests and responses. Scanned PDFs with no extractable text are rejected rather than silently ingested as empty content.
