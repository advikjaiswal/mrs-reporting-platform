"use client";

import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DropdownField } from "./select-field";
import { RichTextField } from "./rich-text-field";
import { RISK_PROMPTS, S12_WORD_LIMIT, emptyRiskProject, type RiskProjectValue, type RiskRow } from "@/lib/section12-config";

export function RiskProjectsField({ id, value, onChange, numberPrefix = "12e" }: { numberPrefix?: string; id: string; value: RiskProjectValue[]; onChange: (v: RiskProjectValue[]) => void }) {
  const projects = value.length > 0 ? value : [emptyRiskProject()];

  function update(i: number, patch: Partial<RiskProjectValue>) {
    onChange(projects.map((p, idx) => (idx === i ? { ...p, ...patch } : p)));
  }

  function updateRow(pi: number, ri: number, patch: Partial<RiskRow>) {
    const p = projects[pi];
    const rows = p.rows.map((r, idx) => (idx === ri ? { ...r, ...patch } : r));
    update(pi, { rows });
  }

  return (
    <div className="space-y-4">
      {projects.map((project, pi) => (
        <div key={pi} className="rounded-md border border-border p-4">
          <div className="mb-3 flex items-center justify-between gap-3">
            <p className="text-sm font-semibold text-foreground">Risk &amp; Mitigation — Project / Intervention {pi + 1}</p>
            <Button variant="ghost" size="sm" onClick={() => onChange(projects.filter((_, idx) => idx !== pi))} disabled={projects.length <= 1}>
              <Trash2 className="size-3.5" />
              Remove project / intervention
            </Button>
          </div>

          <div className="mb-4">
            <label htmlFor={`${id}-${pi}-project`} className="mb-1 block text-xs font-medium text-foreground">
              {numberPrefix}.{pi + 1}. Which project / intervention does this risk assessment relate to?
            </label>
            <Input id={`${id}-${pi}-project`} value={project.project} onChange={(e) => update(pi, { project: e.target.value })} />
          </div>

          <div className="space-y-4">
            {RISK_PROMPTS.map((prompt, ri) => {
              const row = project.rows[ri];
              return (
                <div key={ri} className="rounded-md border border-border/70 bg-muted/20 p-3">
                  <p className="mb-3 text-sm font-medium text-foreground">{numberPrefix}.{pi + 1}.{ri + 1}. {prompt}</p>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-foreground">{numberPrefix}.{pi + 1}.{ri + 1}a. Risk faced</label>
                      <RichTextField id={`${id}-${pi}-r${ri}-faced`} value={row.faced} onChange={(v) => updateRow(pi, ri, { faced: v })} wordLimit={S12_WORD_LIMIT} />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-foreground">{numberPrefix}.{pi + 1}.{ri + 1}b. Mitigation strategy applied / to be applied</label>
                      <RichTextField id={`${id}-${pi}-r${ri}-mitigation`} value={row.mitigation} onChange={(v) => updateRow(pi, ri, { mitigation: v })} wordLimit={S12_WORD_LIMIT} />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-foreground">{numberPrefix}.{pi + 1}.{ri + 1}c. Effect on outcomes / impact</label>
                      <RichTextField id={`${id}-${pi}-r${ri}-effect`} value={row.effect} onChange={(v) => updateRow(pi, ri, { effect: v })} wordLimit={S12_WORD_LIMIT} />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-foreground">{numberPrefix}.{pi + 1}.{ri + 1}d. Status</label>
                      <DropdownField options={["Resolved", "Active", "Emerging"]} value={row.status} onChange={(v) => updateRow(pi, ri, { status: v })} />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-xs font-medium text-foreground">{numberPrefix}.{pi + 1}.{ri + 1}e. Remark / additional information</label>
                      <RichTextField id={`${id}-${pi}-r${ri}-remark`} value={row.remark} onChange={(v) => updateRow(pi, ri, { remark: v })} wordLimit={S12_WORD_LIMIT} />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-4">
            <label className="mb-1 block text-xs font-medium text-foreground">{numberPrefix}.{pi + 1}.{RISK_PROMPTS.length + 1}. Remark / additional information</label>
            <RichTextField id={`${id}-${pi}-remark`} value={project.remark} onChange={(v) => update(pi, { remark: v })} wordLimit={S12_WORD_LIMIT} />
          </div>
        </div>
      ))}
      <Button variant="outline" size="sm" onClick={() => onChange([...projects, emptyRiskProject()])}>
        <Plus className="size-3.5" />
        Add project / intervention
      </Button>
    </div>
  );
}
