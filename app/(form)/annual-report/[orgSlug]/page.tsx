import { notFound } from "next/navigation";
import { AnnualReportForm } from "@/components/form/annual-report-form";
import { getOrgBySlug } from "@/data/selectors";
import { formSections } from "@/data/form-sections";
import { formGuidance } from "@/data/form-guidance";

export default async function AnnualReportFormPage({ params }: { params: Promise<{ orgSlug: string }> }) {
  const { orgSlug } = await params;
  const org = getOrgBySlug(orgSlug);
  if (!org) notFound();

  return <AnnualReportForm orgSlug={orgSlug} sections={formSections} guidance={formGuidance} />;
}
