"use client";

import { Plus, Trash2, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Section12Input } from "./section12-input";
import { RichTextField } from "./rich-text-field";
import { MECHANISM_DEFS, S12_WORD_LIMIT, emptySustainabilityProject, type SustainabilityProjectValue } from "@/lib/section12-config";

export function SustainabilityProjectsField({
  id,
  value,
  onChange,
}: {
  id: string;
  value: SustainabilityProjectValue[];
  onChange: (v: SustainabilityProjectValue[]) => void;
}) {
  const projects = value.length > 0 ? value : [emptySustainabilityProject()];

  function updateProject(i: number, patch: Partial<SustainabilityProjectValue>) {
    onChange(projects.map((p, idx) => (idx === i ? { ...p, ...patch } : p)));
  }

  function toggleMechanism(pi: number, mi: number, checked: boolean) {
    const p = projects[pi];
    const mechanisms = p.mechanisms.map((m, idx) => (idx === mi ? { ...m, checked } : m));
    updateProject(pi, { mechanisms });
  }

  function updateMechanismField(pi: number, mi: number, label: string, fieldValue: string) {
    const p = projects[pi];
    const mechanisms = p.mechanisms.map((m, idx) => (idx === mi ? { ...m, fields: { ...m.fields, [label]: fieldValue } } : m));
    updateProject(pi, { mechanisms });
  }

  function updateMechanismMeta(pi: number, mi: number, key: "why" | "remark", metaValue: string) {
    const p = projects[pi];
    const mechanisms = p.mechanisms.map((m, idx) => (idx === mi ? { ...m, [key]: metaValue } : m));
    updateProject(pi, { mechanisms });
  }

  function addProject() {
    onChange([...projects, emptySustainabilityProject()]);
  }

  function removeProject(i: number) {
    if (projects.length <= 1) return;
    onChange(projects.filter((_, idx) => idx !== i));
  }

  return (
    <div className="space-y-4">
      {projects.map((project, pi) => (
        <div key={pi} className="rounded-md border border-border p-4">
          <div className="mb-3 flex items-center justify-between gap-3">
            <p className="text-sm font-semibold text-foreground">Sustainability project / intervention {pi + 1}</p>
            <Button variant="ghost" size="sm" onClick={() => removeProject(pi)} disabled={projects.length <= 1}>
              <Trash2 className="size-3.5" />
              Remove this project
            </Button>
          </div>

          <div className="mb-3">
            <label htmlFor={`${id}-${pi}-name`} className="mb-1 block text-xs font-medium text-foreground">
              Project / intervention name
            </label>
            <Input id={`${id}-${pi}-name`} value={project.name} onChange={(e) => updateProject(pi, { name: e.target.value })} />
          </div>

          <p className="mb-2 text-xs text-muted-foreground">
            Select every sustainability mechanism that applies to this project. Each selected mechanism opens its own dedicated
            fields.
          </p>

          <div className="space-y-2">
            {MECHANISM_DEFS.map((def, mi) => {
              const entry = project.mechanisms[mi];
              return (
                <div key={def.name} className="rounded-md border border-border">
                  <label className="flex cursor-pointer items-center gap-2 bg-muted/40 px-3 py-2.5">
                    <Checkbox checked={entry.checked} onCheckedChange={(c) => toggleMechanism(pi, mi, c === true)} />
                    <span className="flex-1 text-sm font-medium text-foreground">{def.name}</span>
                    <ChevronDown className={`size-4 text-muted-foreground transition-transform ${entry.checked ? "rotate-180" : ""}`} />
                  </label>
                  {entry.checked && (
                    <div className="space-y-3 border-t border-border p-3">
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        {def.fields.map((f) => (
                          <Section12Input
                            key={f.label}
                            id={`${id}-${pi}-m${mi}-${f.label}`}
                            type={f.type}
                            datePicker={def.name === "Community-owned structures established" && f.label === "Date(s) of establishment"}
                            label={f.label}
                            options={f.options}
                            value={entry.fields[f.label] ?? ""}
                            onChange={(v) => updateMechanismField(pi, mi, f.label, v)}
                          />
                        ))}
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium text-foreground">If the mechanism is not present, please explain why</label>
                        <RichTextField id={`${id}-${pi}-m${mi}-why`} value={entry.why} onChange={(v) => updateMechanismMeta(pi, mi, "why", v)} wordLimit={S12_WORD_LIMIT} />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium text-foreground">Remark / additional information</label>
                        <RichTextField id={`${id}-${pi}-m${mi}-remark`} value={entry.remark} onChange={(v) => updateMechanismMeta(pi, mi, "remark", v)} wordLimit={S12_WORD_LIMIT} />
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="mt-3">
            <label className="mb-1 block text-xs font-medium text-foreground">Remark / additional information</label>
            <RichTextField id={`${id}-${pi}-remark`} value={project.remark} onChange={(v) => updateProject(pi, { remark: v })} wordLimit={S12_WORD_LIMIT} />
          </div>
        </div>
      ))}
      <Button variant="outline" size="sm" onClick={addProject}>
        <Plus className="size-3.5" />
        Add project / intervention
      </Button>
    </div>
  );
}
