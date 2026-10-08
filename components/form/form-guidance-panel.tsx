import { BookOpen } from "lucide-react";
import type { FormGuidanceEntry } from "@/types";

function GuidanceList({ title, items }: { title: string; items: string[] }) {
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{title}</p>
      <ul className="mt-1.5 space-y-1.5">
        {items.map((item) => (
          <li key={item} className="text-sm leading-snug text-foreground/90">
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function FormGuidancePanel({ guidance, sectionTitle }: { guidance?: FormGuidanceEntry; sectionTitle: string }) {
  return (
    <aside className="max-h-64 w-full shrink-0 overflow-y-auto border-border bg-muted/20 sm:max-h-none sm:w-80 sm:border-l">
      <div className="space-y-5 p-5">
        <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
          <BookOpen className="size-4 text-primary" />
          Guidance — {sectionTitle}
        </div>
        {!guidance && <p className="text-sm text-muted-foreground">No additional guidance for this section.</p>}
        {guidance?.whatToInclude && <GuidanceList title="What to include" items={guidance.whatToInclude} />}
        {guidance?.whatNotToInclude && <GuidanceList title="What not to include" items={guidance.whatNotToInclude} />}
        {guidance?.requiredEvidence && <GuidanceList title="Required evidence" items={guidance.requiredEvidence} />}
        {guidance?.wordLimit && (
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Word limit</p>
            <p className="mt-1.5 text-sm text-foreground/90">{guidance.wordLimit} words</p>
          </div>
        )}
        {guidance?.definitions && guidance.definitions.length > 0 && (
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Definitions</p>
            <dl className="mt-1.5 space-y-2">
              {guidance.definitions.map((d) => (
                <div key={d.term}>
                  <dt className="text-sm font-medium text-foreground">{d.term}</dt>
                  <dd className="text-sm text-muted-foreground">{d.definition}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}
      </div>
    </aside>
  );
}
