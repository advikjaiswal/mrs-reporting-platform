import { notFound } from "next/navigation";
import Link from "next/link";
import { FileEdit } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { getOrgBySlug } from "@/data/selectors";

export default async function OrgSubmissionsPage({ params }: { params: Promise<{ orgSlug: string }> }) {
  const { orgSlug } = await params;
  const org = getOrgBySlug(orgSlug);
  if (!org) notFound();

  return (
    <div className="p-6">
      <Card>
        <CardContent className="flex flex-col items-center gap-3 py-16 text-center">
          <div className="flex size-12 items-center justify-center rounded-full bg-primary/10">
            <FileEdit className="size-5 text-primary" />
          </div>
          <div className="space-y-1">
            <p className="text-base font-medium text-foreground">Annual Report — {org.reportingYear}</p>
            <p className="max-w-sm text-sm text-muted-foreground">
              A submission history list is coming in a later build phase. For now, open the live Annual Report form directly.
            </p>
          </div>
          <Button render={<Link href={`/annual-report/${orgSlug}`} />} nativeButton={false} className="mt-2">
            Open Annual Report form
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
