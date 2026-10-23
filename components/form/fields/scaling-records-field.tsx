"use client";

import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Section12Input } from "./section12-input";
import { RichTextField } from "./rich-text-field";
import { S12_WORD_LIMIT, emptyScalingRecord, type ScalingRecordValue } from "@/lib/section12-config";

export function ScalingRecordsField({ id, value, onChange }: { id: string; value: ScalingRecordValue[]; onChange: (v: ScalingRecordValue[]) => void }) {
  const records = value.length > 0 ? value : [emptyScalingRecord()];

  function update(i: number, patch: Partial<ScalingRecordValue>) {
    onChange(records.map((r, idx) => (idx === i ? { ...r, ...patch } : r)));
  }

  return (
    <div className="space-y-4">
      {records.map((r, i) => (
        <div key={i} className="rounded-md border border-border p-4">
          <div className="mb-3 flex items-center justify-between gap-3">
            <p className="text-sm font-semibold text-foreground">Scaling opportunity {i + 1}</p>
            <Button variant="ghost" size="sm" onClick={() => onChange(records.filter((_, idx) => idx !== i))} disabled={records.length <= 1}>
              <Trash2 className="size-3.5" />
              Remove record
            </Button>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor={`${id}-${i}-project`} className="mb-1 block text-xs font-medium text-foreground">
                Project / intervention
              </label>
              <Input id={`${id}-${i}-project`} value={r.project} onChange={(e) => update(i, { project: e.target.value })} />
            </div>
            <Section12Input
              id={`${id}-${i}-potential`}
              type="select"
              label="Potential for expansion/replication"
              options={["Yes", "No", "Uncertain"]}
              value={r.potential}
              onChange={(v) => update(i, { potential: v })}
            />
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-foreground">a) Geographies it can be scaled to</label>
              <RichTextField id={`${id}-${i}-geo`} value={r.geographies} onChange={(v) => update(i, { geographies: v })} wordLimit={S12_WORD_LIMIT} />
            </div>
            <div>
              <label htmlFor={`${id}-${i}-audience`} className="mb-1 block text-xs font-medium text-foreground">
                b) Target audience size (include target group and estimated number)
              </label>
              <Input id={`${id}-${i}-audience`} value={r.audienceSize} onChange={(e) => update(i, { audienceSize: e.target.value })} />
            </div>
            <div>
              <label htmlFor={`${id}-${i}-timing`} className="mb-1 block text-xs font-medium text-foreground">
                c) Planned / potential time of scaling
              </label>
              <Input id={`${id}-${i}-timing`} value={r.timing} onChange={(e) => update(i, { timing: e.target.value })} />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-foreground">
                d) Challenges foreseen in scaling (implementation, outcome/impact quality, ownership, systemic hurdles, etc.)
              </label>
              <RichTextField id={`${id}-${i}-challenges`} value={r.challenges} onChange={(v) => update(i, { challenges: v })} wordLimit={S12_WORD_LIMIT} />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-foreground">e) Changes needed to customise the intervention for another region</label>
              <RichTextField id={`${id}-${i}-adaptation`} value={r.adaptation} onChange={(v) => update(i, { adaptation: v })} wordLimit={S12_WORD_LIMIT} />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-foreground">Remark / additional information</label>
              <RichTextField id={`${id}-${i}-remark`} value={r.remark} onChange={(v) => update(i, { remark: v })} wordLimit={S12_WORD_LIMIT} />
            </div>
          </div>
        </div>
      ))}
      <Button variant="outline" size="sm" onClick={() => onChange([...records, emptyScalingRecord()])}>
        <Plus className="size-3.5" />
        Add project / intervention
      </Button>
    </div>
  );
}
