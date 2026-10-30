Hi everyone,

The requested MRS form corrections and submission-answer CSV downloads are now live for internal testing.

Portal: https://mrs-reporting-platform.vercel.app/login

Please use your assigned account. Login details should be shared privately. Use dummy data and test documents in an organisation assigned for testing; please do not overwrite an actual grantee report.

Suggested testing flow:

1. Login and access
Sign in, sign out, and sign in again. A partner should see only their organisation. VIC users should see organisations in their assigned thematic areas. ZBL/RMF accounts should be able to review but not edit. Super Admin should also see Users, Form Builder and Audit Log.

2. Start the annual report
Partners: open Annual Report from your organisation overview. VIC/Super Admin: open Organisations, select the test organisation and choose Open Annual Report. Use the authenticated portal above, not the separate public demo form.

3. Guidelines and question markers
Under Before You Start, check the new instruction to name each document with the project/operation/activity/administrative task and date. A red * identifies a configured required field. The MCA reporting badge identifies MCA/CSR reporting information; it does not mean you must answer Yes to a checkbox.

4. Work through all 17 sections
Check that section names match between the form and its left navigation. Try text, dropdowns, checkboxes, dates, narrative formatting, table rows and evidence links. Confirm that conditional questions appear when relevant. The separate public visualisation also uses the corresponding form section names.

5. Check remarks independently
Enter a different note in two or three sections. Switch between them, save, refresh, then reopen. Each section should retain only its own note, displayed as a numbered question.

6. Financial tables
Add at least two receipts/expenditure rows with different budgeted and actual amounts. Check row variance, total receipts, total expenditure and closing balance against your calculations. Add and remove a row and check the totals again.

7. Section 12
Add two projects/interventions. Select Community-owned structures established, choose an establishment date from the calendar and confirm DD/MM/YYYY after saving and reopening. Check sustainability, scaling and convergence entries remain separate. In Risk & Mitigation, check every prompt and answer field is numbered, then test more than one project.

8. Supporting documents
Use the dedicated file-upload questions or Section 17 to upload a small dummy PDF/image named with the activity and date. Save and check it appears in Documents and opens correctly. Check that an unsupported file type gives a clear error. For an evidence cell inside a repeatable table, test its saved link/note; its paperclip control is not a persisted upload path in this build.

9. Save and resume
After editing, wait for All changes saved. Also try Save Draft. Refresh, sign out and sign back in. The latest saved answers, remarks, date and document references should remain.

10. Review and submit
On a disposable test report only, choose Review & Submit, check the section summary, then Confirm & Submit. Confirm the organisation/submission status changes to Submitted. Reopen the report and verify it is locked and cannot be saved again. Please submit only once and do not use a real grantee report for this test.

11. VIC review and dashboards
Open Portfolio Overview, Organisations, Submissions, Compliance and Documents. Check the test report appears in the correct scope and the dashboard values agree with the entered data. Try the available theme, tier and reporting-year filters. Only FY 2025–26 currently has reporting data; other years do not have cross-year results.

12. Export and compare
In Submissions, download the individual report's CSV and Download Answers CSV for all submissions in your scope. Open both in Excel. Compare remarks, dates, financial figures, project rows, Unicode text and evidence references with the saved form. The answer file has one row per answer/table cell, with section, question and row path. Summary CSV is a separate status-only export. Native .xlsx download is not part of this release.

13. Access boundaries
Using a different test-role account, check that an organisation, document or individual CSV outside its scope is denied. Do not share account passwords or private report links in the group.

14. Super Admin checks
Confirm Users, Form Builder and Audit Log open, and check draft-save, upload and submission events in the audit log. Please coordinate account/permission changes and form-version publishing separately: they affect the shared live environment. The return-for-correction server action exists, but there is currently no return button in the UI; flag correction requests to the administrator.

15. Desktop and mobile
Repeat the remarks, calendar, table and navigation checks on a phone and a laptop. Note any clipped labels, inaccessible controls or unusual scrolling.

Please report any issue with: your role, device/browser, page/section/question, steps taken, expected result, actual result, and a screenshot with private information hidden.

This is internal pilot testing. Please use non-sensitive dummy documents: app document links check permissions, but the underlying file store remains public-access if a raw storage URL is disclosed. Please also flag any unclear wording or missing questions, even where the software works as expected.
