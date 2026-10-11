"use client";

import { useParams } from "next/navigation";
import { AnnualReportForm } from "@/components/form/annual-report-form";
import { formSections } from "@/data/form-sections";
import { formGuidance } from "@/data/form-guidance";

export default function AnnualReportFormPage() {
  const { orgSlug } = useParams<{ orgSlug: string }>();
  return <AnnualReportForm orgSlug={orgSlug} sections={formSections} guidance={formGuidance} />;
}
