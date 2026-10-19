import { BookOpen, PanelRightClose, PanelRightOpen, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import type { FormGuidanceEntry } from "@/types";

function GuidanceList({ title, items }: { title: string; items: string[] }) {
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{title}</p>
      <ul className="mt-2 space-y-2">
        {items.map((item) => (
          <li key={item} className="text-sm leading-relaxed text-foreground/90">
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function FormGuidancePanel({
  guidance,
  sectionTitle,
  collapsed,
  onToggleCollapsed,
}: {
  guidance?: FormGuidanceEntry;
  sectionTitle: string;
  collapsed: boolean;
  onToggleCollapsed: () => void;
}) {
  if (collapsed) {
    return (
      <aside className="hidden shrink-0 border-l border-border p-2 sm:block">
        <Button variant="ghost" size="icon-sm" onClick={onToggleCollapsed} title="Expand guidance panel">
          <PanelRightOpen className="size-4" />
        </Button>
      </aside>
    );
  }

  return (
    <aside className="max-h-64 w-full shrink-0 overflow-y-auto border-border bg-muted/20 sm:max-h-none sm:w-80 sm:border-l">
      <div className="flex items-center justify-between gap-2 border-b border-border/70 px-5 py-3">
        <div className="flex min-w-0 items-center gap-2 text-sm font-semibold text-foreground">
          <BookOpen className="size-4 shrink-0 text-primary" />
          <span className="truncate">Guidance: {sectionTitle}</span>
        </div>
        <Button variant="ghost" size="icon-sm" onClick={onToggleCollapsed} title="Collapse guidance panel" className="shrink-0">
          <PanelRightClose className="size-4" />
        </Button>
      </div>
      <div className="space-y-6 p-5">
        {!guidance && <p className="text-sm text-muted-foreground">No additional guidance for this section.</p>}
        {guidance?.whatToInclude && <GuidanceList title="What to include" items={guidance.whatToInclude} />}
        {guidance?.whatNotToInclude && <GuidanceList title="What not to include" items={guidance.whatNotToInclude} />}
        {guidance?.requiredEvidence && <GuidanceList title="Required evidence" items={guidance.requiredEvidence} />}
        {guidance?.wordLimit && (
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Word limit</p>
            <p className="mt-2 text-sm text-foreground/90">{guidance.wordLimit} words</p>
          </div>
        )}
        {guidance?.definitions && guidance.definitions.length > 0 && (
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Definitions</p>
            <dl className="mt-2 space-y-3">
              {guidance.definitions.map((d) => (
                <div key={d.term}>
                  <dt className="text-sm font-medium text-foreground">{d.term}</dt>
                  <dd className="mt-0.5 text-sm leading-relaxed text-muted-foreground">{d.definition}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}
      </div>
      <Separator />
      <div className="flex items-start gap-2 p-5 text-xs leading-relaxed text-muted-foreground">
        <Info className="mt-0.5 size-3.5 shrink-0" />
        <div className="space-y-1.5">
          <p>All information is mandatory where available. If not applicable, write &quot;N/A&quot;; if unavailable, write &quot;Not available&quot;. Do not leave fields blank.</p>
          <p>Highlight all sensitive or confidential information in RED font. This information will otherwise appear in the public CSR Impact Assessment Report.</p>
          <p>Please reach out to your VIC PoC if you have any unresolved queries or doubts. We will be happy to help you with the same.</p>
        </div>
      </div>
    </aside>
  );
}
