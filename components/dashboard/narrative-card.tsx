import { Quote } from "lucide-react";
import Link from "next/link";

/** Qualitative insight card — Funding Relevance's "qualitative insight cards" spec, and reused
 *  anywhere a free-text answer should sit alongside the numbers rather than be dropped. Always
 *  attributed to the real organisation it came from, never anonymized into a generic quote. */
export function NarrativeCard({ quote, orgName, orgSlug, meta }: { quote: string; orgName: string; orgSlug: string; meta?: string }) {
  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <Quote className="mb-1.5 size-4 text-muted-foreground/50" />
      <p className="text-sm leading-relaxed text-foreground">{quote}</p>
      <div className="mt-3 flex items-center justify-between">
        <Link href={`/app/organisations/${orgSlug}`} className="text-xs font-medium text-primary hover:underline">
          {orgName}
        </Link>
        {meta && <span className="text-[11px] text-muted-foreground">{meta}</span>}
      </div>
    </div>
  );
}
