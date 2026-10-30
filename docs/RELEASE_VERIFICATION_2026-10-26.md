# Production release verification — 26 October 2026

Production: https://mrs-reporting-platform.vercel.app

Released deployment: `dpl_EpSygYkAg7pbUHcpBZNJ3ifSmrnw`
Candidate URL: https://mrs-reporting-platform-l9k4ddblm-adviks-projects-3874d3e7.vercel.app
Previous deployment, retained for rollback: `dpl_5Fyo3mVCR4oFDeymh4tdZUPKpjkT`
Previous URL: https://mrs-reporting-platform-8mlzx7cxo-adviks-projects-3874d3e7.vercel.app

## Release procedure

1. Confirmed existing linked Vercel project `prj_er80C3NQ5ZdYCY0VuCCBawwdbyU5` and owner.
2. Re-ran nine regression/unit tests, TypeScript and diff checks successfully.
3. Built with production settings using `vercel deploy --prod --skip-domain --yes`.
4. Vercel compiled the app, passed TypeScript and completed the production build (49 seconds). The local CLI connection dropped during build progress; inspected the existing candidate and confirmed `Ready` rather than issuing a duplicate deployment.
5. Checked candidate health (`db: connected`) and exact new guidelines before promotion.
6. Promoted the tested candidate to production and inspected the public alias to confirm the deployment ID.
7. Performed live checks below. No migration, reseed, environment change or auth-policy change was applied.

## Verified on the public website

- 24 public routes returned HTTP 200 without the checked server-error markers; includes public portfolio/detail/form routes and `/api/health`.
- Database health returned `status: ok`, `db: connected` before and after promotion.
- Existing Super Admin, partner, VIC, ZBL and RMF accounts could log in.
- Users, Form Builder, Audit Log, Documents, Compliance and Notifications screens rendered.
- Combined answer CSV downloaded through the authenticated UI: 311 rows, 15 columns, two existing organisations, original form versions `1.1` and `1.16`, nested row paths and original JSON values.
- A clearly labelled temporary internal QA organisation was used for writes. Existing grantee reports were not edited.
- Distinct Section 13 and Section 14 remarks persisted independently to Postgres.
- Establishment calendar selected and stored `05/10/2026` under the existing nested answer key.
- A harmless 68-byte PNG uploaded through Section 17, produced an Attachment record and opened as a 1×1 image through `/api/attachments/<id>`.
- Review & Submit / Confirm & Submit created a `SUBMITTED` report. Reopening showed the edit-lock message and no Save Draft button.
- Individual QA answer CSV downloaded: 151 rows; retained both exact remarks, date, submitted status and attachment reference.
- Partner access to the QA organisation's report, document and individual CSV was denied. Its own submitted report remained accessible and locked.
- VIC Livelihoods export contained only the QA fixture and Deccan Farmers' Alliance (265 rows), excluding Wildlife Conservation Trust. A direct out-of-theme report request showed Page not found.
- ZBL and RMF could view the existing draft but saw View only and no Save Draft button.
- The released deployment's error-level runtime-log query returned no error records during this test window.

## Cleanup and limits

The temporary QA organisation, submission, dummy Blob upload, attachment metadata and organisation-scoped test notifications/audit entries were removed after testing. A local test-evidence snapshot was retained under `/private/tmp/mrs-release-qa-evidence.json`. Login audit events remain as normal authentication history.

This is bounded release verification, not a guarantee that every possible input/device has no defects. Existing limitations remain: no native XLSX generation; repeatable-table paperclip selections are not persisted uploads; no UI return-for-correction button; underlying Blob storage is public-access if a raw storage URL is disclosed. Use dummy documents for internal testing. No production form schema edits or permission changes were made during these checks.

Full repository lint still has the six pre-existing React-hook errors/two warnings described in the correction handover. Changed/new code lint and TypeScript pass. The remote production build resolves the prior local font/port-environment build blocker.

Group testing text: `docs/GROUP_TEST_FLOW.md`.
