import type { ReactNode } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface ChartPanelProps {
  title: string;
  action?: { label: string; href: string };
  children: ReactNode;
  className?: string;
}

export function ChartPanel({ title, action, children, className }: ChartPanelProps) {
  return (
    <Card className={className}>
      <CardHeader className="flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-semibold">{title}</CardTitle>
        {action && (
          <Link href={action.href} className="flex items-center text-xs font-medium text-primary hover:underline">
            {action.label}
            <ChevronRight className="size-3.5" />
          </Link>
        )}
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}
