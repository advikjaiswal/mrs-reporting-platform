import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Leaf } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getOrgBySlug } from "@/data/selectors";

export default async function AnnualReportLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ orgSlug: string }>;
}) {
  const { orgSlug } = await params;
  const org = getOrgBySlug(orgSlug);
  if (!org) notFound();

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="flex items-center justify-between border-b border-border px-6 py-3">
        <div className="flex items-center gap-3">
          <div className="flex size-7 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <Leaf className="size-3.5" />
          </div>
          <div className="leading-tight">
            <p className="text-sm font-semibold text-foreground">Annual Report — {org.reportingYear}</p>
            <p className="text-xs text-muted-foreground">{org.name}</p>
          </div>
        </div>
        <Button variant="ghost" size="sm" render={<Link href={`/organisations/${orgSlug}`} />} nativeButton={false}>
          <ArrowLeft className="size-4" />
          Exit to Partner Portal
        </Button>
      </header>
      <div className="flex-1">{children}</div>
    </div>
  );
}
