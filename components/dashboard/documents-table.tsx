"use client";

import { useState } from "react";
import { Search, FileText } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { ProgrammeDocument } from "@/types";

export function DocumentsTable({ documents }: { documents: (ProgrammeDocument & { orgName: string })[] }) {
  const [query, setQuery] = useState("");
  const q = query.toLowerCase();
  const filtered = documents.filter(
    (d) => d.name.toLowerCase().includes(q) || d.orgName.toLowerCase().includes(q) || d.section.toLowerCase().includes(q) || d.documentType.toLowerCase().includes(q)
  );

  return (
    <div>
      <div className="relative mb-3 max-w-xs">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
        <Input placeholder="Search documents..." className="pl-8" value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Document Name</TableHead>
            <TableHead>Organisation</TableHead>
            <TableHead>Section</TableHead>
            <TableHead>Type</TableHead>
            <TableHead>Uploaded On</TableHead>
            <TableHead>Version</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {filtered.map((d) => (
            <TableRow key={d.id}>
              <TableCell className="flex items-center gap-2 font-medium">
                <FileText className="size-3.5 shrink-0 text-muted-foreground" />
                {d.name}
              </TableCell>
              <TableCell className="text-muted-foreground">{d.orgName}</TableCell>
              <TableCell className="text-muted-foreground">{d.section}</TableCell>
              <TableCell className="text-muted-foreground">{d.documentType}</TableCell>
              <TableCell className="text-muted-foreground">{d.uploadedOn}</TableCell>
              <TableCell className="text-muted-foreground">{d.version}</TableCell>
            </TableRow>
          ))}
          {filtered.length === 0 && (
            <TableRow>
              <TableCell colSpan={6} className="py-6 text-center text-xs text-muted-foreground">
                No documents match your search.
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  );
}
