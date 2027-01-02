# Alumnx Navigator — Demo and Release Runbook

## Before the demo
- Open the production URL: https://alumnx-navigator.vercel.app.
- Use a dedicated demo account and synthetic resume data. Never upload a real candidate's private resume during a public demo.
- Confirm Supabase Auth email confirmation and redirect behavior for the demo account in advance.
- Confirm the organiser Jobs MCP endpoint/token is configured before demonstrating live job search. If it is not configured, present the explicit unavailable state and use the manual job-description evaluator instead.
- Do not claim retrieval quality metrics unless the retrieval evaluation has actually been run.

## Suggested 8–10 minute product walkthrough
1. **Landing and sign-in:** explain that candidate data is private and authentication is required.
2. **Candidate profile:** show editable candidate information and explain that resume re-analysis preserves candidate edits.
3. **Resume intelligence:** upload a synthetic PDF or DOCX, process it, and distinguish explicit skills from inferred skills and missing information.
4. **Evidence-backed assistant:** ask a question about the Alumnx programme or FDE Talent Hunt. Show citations and source cards; ask an unrelated question to demonstrate honest uncertainty.
5. **Conversation continuity:** start a follow-up, switch to a prior conversation, and show restored answer/source cards.
6. **Feedback and controls:** submit one helpful/unhelpful vote and explain one vote per answer.
7. **Job matching:** paste a representative job description. Explain required/preferred skill separation, eligibility gates, and deterministic score breakdown.
8. **Security and reliability:** briefly show owner-scoped data, request limits, token usage ledger, and passing CI.

## Claims to avoid
- Do not say the Alumnx Jobs MCP integration is live unless a real organiser endpoint and token have been configured and tested.
- Do not present token counts as exact monetary cost. Provider pricing/gateway billing must be confirmed before showing cost estimates.
- Do not claim measured retrieval accuracy until the evaluation set has been run and results recorded.
- Do not claim complete browser E2E or two-user Storage isolation until those tests have passed.
- Do not imply resume analysis independently verifies a candidate's qualifications.
- The agent does not submit job applications.

## Final submission checks
- Confirm production homepage, login, health endpoint, and authenticated dashboard.
- Test signup/login and email redirects using a dedicated account.
- Test resume upload, processing, profile preservation, assistant citations, conversation restoration, feedback, and manual job matching.
- Confirm rate-limit responses return HTTP 429 after the configured threshold.
- Confirm no secrets, personal candidate documents, or private MCP URLs/tokens are present in the public repository.
- Submit the production URL, public GitHub repository URL, and a concise explanation video through the organiser's official form.
