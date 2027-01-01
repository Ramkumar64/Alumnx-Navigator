# Alumnx Navigator

**Evidence-backed AI Career Intelligence Assistant**

Alumnx Navigator helps candidates understand their career profile, explore relevant opportunities, and receive explainable recommendations grounded in retrieved evidence and deterministic application logic.

## Product principles

- **Evidence before answers:** factual claims should be traceable to retrieved sources or tool results.
- **Abstain when evidence is insufficient:** explain what is missing instead of inventing an answer.
- **Code owns critical decisions:** job-match scoring, access control, validation, and usage accounting remain deterministic and testable.
- **Least-privilege data access:** candidate data is private and scoped to the authenticated user.
- **Human control:** the agent can discover and explain opportunities; it must not submit job applications.

## Planned stack

- Next.js + TypeScript for the web application and server-side routes.
- Supabase (PostgreSQL, Auth, Storage) for application data and user identity.
- pgvector for semantic retrieval over the approved Alumnx Knowledge Base.
- Google Gemini SDK using the Alumnx-provided gateway for generation and embeddings.
- Alumnx Jobs MCP for supported job discovery tools.
- Vercel for deployment.

These are intended architecture choices. Implementation and verification status will be recorded honestly as work progresses.

## Security

Never commit API keys, service-role credentials, access tokens, private MCP URLs, candidate resumes, or other personal data.

Local secrets belong in `.env.local`. The file must be ignored by Git. Production secrets belong in the hosting provider's encrypted environment-variable settings. Only server-side code may read privileged secrets.

The Alumnx Gemini gateway logs requests and responses for organisers. Use synthetic or non-confidential test data during development.

## Development status

The repository foundation is being established. Features are not considered complete until implementation, tests, and a deployment check have been recorded.
Supabase integration setup in progress.

See [ARCHITECTURE.md](./ARCHITECTURE.md), [ROADMAP.md](./ROADMAP.md), and [SECURITY.md](./SECURITY.md).
