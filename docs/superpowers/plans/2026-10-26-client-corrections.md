# Client corrections implementation plan

Goal: implement the client's October 26 form corrections and full-answer CSV export, and explain the authenticated pilot workflow.

Architecture: retain the public demo and real authenticated app. Fix shared form components so both benefit. Export the canonical submission JSON using its pinned schema and existing organisation permissions; no production data/schema changes are needed.

- [x] Reproduce remarks carry-over, then synchronise editor value/identity on section changes; present remarks as numbered questions.
- [x] Add exact document naming guidance, explain required/MCA markers, number risk prompts, align visualisation navigation with form titles.
- [x] Replace establishment text with a calendar storing DD/MM/YYYY; accept existing ISO dates without rewriting saved records.
- [x] Test CSV escaping/formula protection and nested answer flattening; add authenticated answer CSV download alongside summary CSV.
- [ ] Run type checking, lint, build, browser regression checks, and export/access tests where environment permits.
- [x] Record backend format, access URLs, pilot checklist and verified/pending status in client update documentation. Do not promise a rollout date without live workflow/UAT evidence.

Constraints: leave existing PDF files alone; no deploy, production writes, seed run or database push. Preserve existing answers and schema versions. Do not equate local UI checks with database-backed pilot acceptance.

Review focus: switching between identical remarks keys; nested arrays and missing values; CSV formula injection; old establishment date values; exports outside the caller's organisation scope.

Verification status: unit tests, TypeScript, targeted lint and local browser checks pass. Full lint retains pre-existing errors. Production build and deployed authenticated end-to-end testing are not complete; see `docs/CLIENT_CORRECTIONS_2026-10-26.md`.
