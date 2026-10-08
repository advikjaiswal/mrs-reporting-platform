import { Construction } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

export function ComingSoon({ title, description }: { title: string; description?: string }) {
  return (
    <div className="p-6">
      <Card className="border-dashed">
        <CardContent className="flex flex-col items-center gap-3 py-16 text-center">
          <div className="flex size-12 items-center justify-center rounded-full bg-muted">
            <Construction className="size-5 text-muted-foreground" />
          </div>
          <div className="space-y-1">
            <p className="text-base font-medium text-foreground">{title}</p>
            <p className="max-w-sm text-sm text-muted-foreground">
              {description ?? "This section is scoped for the next build phase — the route is live, the full view isn't built yet."}
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
