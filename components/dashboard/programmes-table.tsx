"use client";

import { useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ProjectStatusDot } from "./status-badge";
import type { JoinedProgramme } from "@/data/selectors";

export function ProgrammesTable({ programmes }: { programmes: JoinedProgramme[] }) {
  const [query, setQuery] = useState("");
  const q = query.toLowerCase();
  const filtered = programmes.filter(
    (p) => p.name.toLowerCase().includes(q) || p.orgName.toLowerCase().includes(q) || p.thematicArea.toLowerCase().includes(q)
  );

  return (
    <div>
      <div className="relative mb-3 max-w-xs">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
        <Input placeholder="Search programmes..." className="pl-8" value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Programme / Project</TableHead>
            <TableHead>Organisation</TableHead>
            <TableHead>Thematic Area</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Location</TableHead>
            <TableHead className="text-right">Start</TableHead>
            <TableHead className="text-right">End</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {filtered.map((p) => (
            <TableRow key={p.id}>
              <TableCell className="font-medium">{p.name}</TableCell>
              <TableCell>
                <Link href={`/organisations/${p.orgSlug}`} className="text-primary hover:underline">
                  {p.orgName}
                </Link>
              </TableCell>
              <TableCell className="text-muted-foreground">{p.thematicArea}</TableCell>
              <TableCell>
                <ProjectStatusDot status={p.status} />
              </TableCell>
              <TableCell className="text-muted-foreground">{p.location.map((l) => l.state).join(", ")}</TableCell>
              <TableCell className="text-right tabular-nums text-muted-foreground">{p.startYear}</TableCell>
              <TableCell className="text-right tabular-nums text-muted-foreground">{p.endYear ?? "—"}</TableCell>
            </TableRow>
          ))}
          {filtered.length === 0 && (
            <TableRow>
              <TableCell colSpan={7} className="py-6 text-center text-xs text-muted-foreground">
                No programmes match your search.
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  );
}
