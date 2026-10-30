# MRS client corrections and pilot handover — 26 October 2026

## Corrections deployed to production

- Added the client's exact document-naming instruction under **Before You Start** in the shared guidelines.
- Replaced the ambiguous MCA star icon with an explicit **MCA reporting** badge. A red `*` means the question is configured as required. The MCA badge identifies reporting relevance, not a demand to tick a checkbox as Yes. Question numbers depend on conditional visibility and the published schema, so the old reference “1T” should be confirmed against the actual question label in UAT. This change does not alter legal applicability or silently change required flags.
- Fixed the remarks editor: each section has its own field component identity, and rich-text editors synchronise with the supplied value instead of only loading on mount. Remarks remain under their section keys and display as numbered, full-width questions labelled **Remarks for this section**.
- Community-owned structures: the establishment date now opens a calendar, displays DD/MM/YYYY, and writes DD/MM/YYYY into the answer. Existing ISO date values still display correctly; arbitrary legacy text is retained visibly until replaced rather than silently discarded. The existing nested answer key `Date(s) of establishment` is preserved for saved-report compatibility.
- Numbered every risk prompt and its answer fields using the enclosing question number, project number and risk number (for example `12e.1.1a`).
- Visualisation navigation now derives the matching section names from the public form definition. Combined outcomes/impact screens name both sections. Administrative navigation such as Organisations/Submissions remains named for its workflow. Long sidebar labels wrap instead of truncating.
- Added **Download Answers CSV**, both across the user's permitted submissions and individually per submission, alongside the existing summary CSV. Native `.xlsx` generation is not included; CSV is the implemented option from the requested Excel-or-CSV choice and opens in Excel.

## How responses are stored

Postgres contains separate records for organisations, users, programmes, reporting periods, form versions, submissions, document metadata, audit events and notifications.

Each organisation has at most one submission for each reporting period. A submission includes:

- Organisation ID and reporting period ID.
- Pinned form schema version ID, so historical reports retain the questions they answered.
- Status (`DRAFT`, `SUBMITTED`, `LOCKED`, `RETURNED`), timestamps and submitting user.
- Answers as structured JSON, grouped by section and question key.
- Section completion JSON and a return-for-correction reason where applicable.

Example answer structure (illustrative data only):

```json
{
  "a13": { "remarks": "Remarks for collaboration only" },
  "a14": { "remarks": "Separate remarks for SDG alignment" },
  "a4": {
    "outputs": [
      { "indicator": "Training sessions", "annualTarget": "20", "annualActual": "18" }
    ]
  }
}
```

Uploaded bytes live in Vercel Blob; Postgres retains filename, uploader, organisation, section/question, size and storage reference. App download links enforce organisation access. The underlying store remains public-access: a leaked raw Blob URL would remain accessible. Private storage is a separate existing launch concern.

The answer CSV is in long format: one row per scalar answer/nested table cell, with organisation, period, status, form version, section, question, answer path and value. Paths preserve project/row identity (array indexes start at zero). Labels come from each submission's pinned schema, not the newest form. Missing configured questions and empty containers are included; unknown saved fields are retained. Rich text has a readable answer column plus its original JSON value. Respondent text is neutralised against spreadsheet formula execution, and UTF-8 BOM supports Excel's Unicode detection.

## Grantee and VIC access

The current production domain is `https://mrs-reporting-platform.vercel.app`. These corrections were deployed and live-verified on 26 October 2026; see `RELEASE_VERIFICATION_2026-10-26.md` for the deployment identity and evidence. A final custom domain can replace the hostname without changing the route structure.

- Common portal: `/login`, then `/app`.
- Each grantee also has a stable authenticated report URL: `/app/report/<organisation-slug>`.
- Partner users land on their own organisation overview and open **Annual Report**. A unique URL is not a passwordless invitation: users still require an account and can access only their permitted organisation.
- VIC users use the same login, then `/app/portfolio`, `/app/organisations`, `/app/submissions`, `/app/documents` and `/app/compliance`. Their access is limited to assigned thematic areas.
- Super Admin users additionally receive `/app/admin/users`, `/app/admin/forms` and `/app/admin/audit`.
- Do not distribute `/annual-report/<slug>` as the live collection link: it is the browser-local public demonstration.

User creation and organisation verification exist in the Super Admin panel. A complete self-service organisation signup/invitation/reset-password flow is not implemented.

## Pilot status and timing

The corrections are deployed on 26 October 2026. The production build and authenticated smoke tests passed using a temporary QA organisation, which was removed after testing. The website is available for VIC internal acceptance testing. This does not substitute for VIC acceptance or establish that every possible workflow/input is defect-free.

Next step: VIC can follow `GROUP_TEST_FLOW.md` with assigned test accounts and dummy data, report issues and approve the pilot. External grantee rollout remains subject to that acceptance and the existing storage/workflow limitations below. Aravind's future updates are not assumed to be part of this scope.

Pilot acceptance checklist:

1. Sign in as a partner and confirm another organisation's form/documents cannot be accessed.
2. Enter distinct remarks in several sections; switch sections, save, refresh and reopen.
3. Select establishment dates and confirm DD/MM/YYYY in both stored answers and answer CSV.
4. Confirm required/MCA markers and tier-dependent visibility for all three grant tiers.
5. Upload a correctly named test document and reopen it through the authenticated download route.
6. Save, resume, review and submit a complete disposable report; confirm its database row, pinned form version, timestamps and edit lock.
7. Sign in as each VIC thematic role and compare dashboard scope with submissions and answer exports.
8. Download individual and combined answer CSVs; compare nested projects, financial rows, remarks, zero values and Unicode against the report.
9. Verify Super Admin user/form/audit access and reviewer read-only access.
10. Run the return-for-correction flow. A backend action exists, but a reviewer-facing return control was not found in the existing UI and is not added by this form-correction pass; this is a specific pre-existing pilot workflow gap.
11. Agree whether the current public-access file store is acceptable for a restricted internal pilot; use a private store before collecting confidential grantee evidence.

## Verification evidence

- Browser reproduced the original Section 13-to-14 remarks leak before the fix.
- Browser verified distinct Section 13 and Section 14 remarks after switching in both directions.
- Browser verified establishment calendar selection `05/10/2026`, and the same displayed value after page reload.
- Browser verified an unauthenticated answer-export request redirects to login before showing any answers. Authenticated combined/individual downloads and partner/VIC scope restrictions were subsequently verified live.
- Unit tests cover date parsing/leap years/legacy ISO/impossible dates, nested export paths, independent remarks, original form labels, missing values, zero/false, rich-text preservation, CSV escaping and formula protection.
- TypeScript and lint for changed/new code pass.
- Full repository lint reports six pre-existing React-hook errors and two warnings in untouched files (public report layout, public MCA page, both form containers, mobile hook, live dataset hook and dashboard import).
- Local builds hit Google Fonts/Turbopack port restrictions. The subsequent Vercel production build passed, and the released website was smoke-tested; details are in `RELEASE_VERIFICATION_2026-10-26.md`.
- No existing grantee reports, database schema or seed data were changed. Temporary QA data was created and removed during the authorised live release tests. The deployment is live; no group/client message was sent.
