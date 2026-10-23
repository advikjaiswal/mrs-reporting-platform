"use client";

import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { RichTextField } from "./rich-text-field";
import { S12_WORD_LIMIT, emptyConvergenceRecord, type ConvergenceRecordValue } from "@/lib/section12-config";

export function ConvergenceRecordsField({ id, value, onChange }: { id: string; value: ConvergenceRecordValue[]; onChange: (v: ConvergenceRecordValue[]) => void }) {
  const records = value.length > 0 ? value : [emptyConvergenceRecord()];

  function update(i: number, patch: Partial<ConvergenceRecordValue>) {
    onChange(records.map((r, idx) => (idx === i ? { ...r, ...patch } : r)));
  }

  return (
    <div className="space-y-4">
      {records.map((r, i) => (
        <div key={i} className="rounded-md border border-border p-4">
          <div className="mb-3 flex items-center justify-between gap-3">
            <p className="text-sm font-semibold text-foreground">Convergence record {i + 1}</p>
            <Button variant="ghost" size="sm" onClick={() => onChange(records.filter((_, idx) => idx !== i))} disabled={records.length <= 1}>
              <Trash2 className="size-3.5" />
              Remove record
            </Button>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor={`${id}-${i}-project`} className="mb-1 block text-xs font-medium text-foreground">
                Project / intervention
              </label>
              <Input id={`${id}-${i}-project`} value={r.project} onChange={(e) => update(i, { project: e.target.value })} />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-foreground">
                a) Convergence with government schemes/missions — scheme, department, government level and nature of convergence
              </label>
              <RichTextField id={`${id}-${i}-government`} value={r.government} onChange={(v) => update(i, { government: v })} wordLimit={S12_WORD_LIMIT} />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-foreground">
                b) Alignment with national/international goals — goal/framework, relevant target and contribution
              </label>
              <RichTextField id={`${id}-${i}-goals`} value={r.goals} onChange={(v) => update(i, { goals: v })} wordLimit={S12_WORD_LIMIT} />
            </div>
            <div>
              <label htmlFor={`${id}-${i}-url`} className="mb-1 block text-xs font-medium text-foreground">
                Supporting evidence URL
              </label>
              <Input id={`${id}-${i}-url`} type="url" value={r.evidenceUrl} onChange={(e) => update(i, { evidenceUrl: e.target.value })} />
            </div>
            <div>
              <label htmlFor={`${id}-${i}-note`} className="mb-1 block text-xs font-medium text-foreground">
                Evidence note / file name
              </label>
              <Input id={`${id}-${i}-note`} value={r.evidenceNote} onChange={(e) => update(i, { evidenceNote: e.target.value })} />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-foreground">Remark / additional information</label>
              <RichTextField id={`${id}-${i}-remark`} value={r.remark} onChange={(v) => update(i, { remark: v })} wordLimit={S12_WORD_LIMIT} />
            </div>
          </div>
        </div>
      ))}
      <Button variant="outline" size="sm" onClick={() => onChange([...records, emptyConvergenceRecord()])}>
        <Plus className="size-3.5" />
        Add project / intervention
      </Button>
    </div>
  );
}
