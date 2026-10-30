export function GuidelinesPanel() {
  return (
    <div className="flex-1 overflow-y-auto">
      <div className="mx-auto max-w-3xl space-y-6 px-6 py-8">
        <div>
          <h2 className="text-xl font-semibold text-foreground">Guidelines for Filling the Minimum Reporting Standard (MRS)</h2>
          <p className="mt-1 text-sm text-muted-foreground">FY 2025–26: For CSR Grantee Partners</p>
        </div>

        <section>
          <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Purpose</h3>
          <p className="mt-2 text-sm leading-relaxed text-foreground/90">
            Capture consistent programme, financial, output, outcome and impact information for development projects or activities
            supported by Rainmatter Foundation for CSR reporting and impact assessment.
          </p>
        </section>

        <section>
          <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Reporting Period</h3>
          <p className="mt-2 text-sm leading-relaxed text-foreground/90">
            Provide information relating to FY 2025–26, unless a field specifically requests cumulative or historical data.
          </p>
        </section>

        <section className="rounded-md border border-[#fab219]/40 bg-[color-mix(in_oklch,var(--chart-2),white_90%)] p-4">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-[#9c6b25]">Important</h3>
          <p className="mt-2 text-sm leading-relaxed text-foreground/90">
            All information is mandatory where available. If not applicable, write &quot;N/A&quot;; if unavailable, write &quot;Not
            available&quot;. Do not leave fields blank.
          </p>
          <p className="mt-2 text-sm leading-relaxed text-foreground/90">
            A red asterisk (*) marks a required field. The amber “MCA reporting” badge identifies information used for
            MCA/CSR reporting; it is not a required-field asterisk. Applicability depends on the question and your grant.
          </p>
        </section>

        <section className="rounded-md border border-primary/30 bg-primary/5 p-4">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-primary">Need Help?</h3>
          <p className="mt-2 text-sm leading-relaxed text-foreground/90">
            Please reach out to your VIC PoC if you have any unresolved queries or doubts. We will be happy to help you with the
            same.
          </p>
        </section>

        <section>
          <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Before You Start</h3>
          <ul className="mt-2 list-disc space-y-2.5 pl-5 text-sm leading-relaxed text-foreground/90">
            <li>
              Keep the grant agreement, approved budget, expenditure statement, Fund Utilisation Certificate (FUC), programme and
              monitoring records, and previous reports ready. Refer to the MRS form for the documents required for each section.
            </li>
            <li>
              Use consistent definitions and beneficiary counts across sections. Where a figure is estimated, mark it clearly as an
              estimate and state the basis.
            </li>
            <li>
              Report what was actually implemented and observed during FY 2025–26. Do not classify activities or outputs as
              outcomes or impact unless supported by evidence.
            </li>
            <li>
              Where multiple projects or interventions are covered, clearly identify the project name in every relevant response,
              using separate rows or entries wherever indicated.
            </li>
            <li>
              Attach or hyperlink supporting documents wherever requested, including the Grant Agreement, FUC, Impact Assessment
              Report, and supporting evidence such as photographs, videos, feedback or records.
            </li>
            <li>
              Every document that gets uploaded needs to be named highlighting the project/operation/activity/administrative task along with the date.
            </li>
            <li>Respect the stated word limits in narrative fields and keep responses concise and specific.</li>
            <li>
              Highlight all sensitive or confidential information in RED font. Otherwise, this information may appear in the public
              CSR Impact Assessment Report.
            </li>
          </ul>
        </section>
      </div>
    </div>
  );
}
