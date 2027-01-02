# Security Policy

## Secrets
- Never commit .env, .env.local, API keys, Supabase service-role keys, MCP bearer tokens, or deployment credentials.
- Use GEMINI_FDE_TALENT_HUNT_KEY only in server-side runtime configuration.
- The Gemini gateway logs prompts and responses for organisers. Use synthetic test data; do not send confidential or personal information.
- Rotate any credential that is accidentally exposed.

## Candidate data
- Authenticate before accessing private candidate records.
- Enforce user ownership in database policies and server-side checks.
- Use private object storage for resumes and short-lived signed URLs when access is needed.
- Do not log resume contents, secrets, or sensitive personal information.

## Agent safety
- Treat retrieved documents and tool outputs as untrusted input.
- Never allow model output to bypass deterministic authorization or scoring logic.
- Do not submit job applications.
- Fail closed when authorization or evidence validation fails.
