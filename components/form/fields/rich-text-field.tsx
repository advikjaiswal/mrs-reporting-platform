"use client";

import { useEffect, useRef } from "react";
import { Bold, Italic, Underline, Strikethrough, Highlighter, Palette, List, ListOrdered } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

function wordCount(html: string): number {
  const text = html.replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").trim();
  return text.length === 0 ? 0 : text.split(/\s+/).length;
}

const HIGHLIGHT_COLOR = "#fef08a";
const TEXT_COLORS = ["#dc2626", "#2563eb", "#16a34a", "#171717"];

export function RichTextField({ value, onChange, wordLimit, id }: { value: string; onChange: (v: string) => void; wordLimit?: number; id: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const count = wordCount(value);
  const over = wordLimit ? count > wordLimit : false;
  const near = wordLimit ? count >= wordLimit * 0.9 && !over : false;

  useEffect(() => {
    if (ref.current && ref.current.innerHTML !== value) {
      ref.current.innerHTML = value || "";
    }
  }, [value, id]);

  function exec(command: string, arg?: string) {
    ref.current?.focus();
    document.execCommand(command, false, arg);
    onChange(ref.current?.innerHTML ?? "");
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-0.5 rounded-t-md border border-b-0 border-input bg-muted/40 p-1">
        <Button type="button" variant="ghost" size="icon-sm" title="Bold" onMouseDown={(e) => e.preventDefault()} onClick={() => exec("bold")}>
          <Bold className="size-3.5" />
        </Button>
        <Button type="button" variant="ghost" size="icon-sm" title="Italic" onMouseDown={(e) => e.preventDefault()} onClick={() => exec("italic")}>
          <Italic className="size-3.5" />
        </Button>
        <Button type="button" variant="ghost" size="icon-sm" title="Underline" onMouseDown={(e) => e.preventDefault()} onClick={() => exec("underline")}>
          <Underline className="size-3.5" />
        </Button>
        <Button type="button" variant="ghost" size="icon-sm" title="Strikethrough" onMouseDown={(e) => e.preventDefault()} onClick={() => exec("strikeThrough")}>
          <Strikethrough className="size-3.5" />
        </Button>
        <div className="mx-0.5 h-4 w-px bg-border" />
        <Button type="button" variant="ghost" size="icon-sm" title="Bulleted list" onMouseDown={(e) => e.preventDefault()} onClick={() => exec("insertUnorderedList")}>
          <List className="size-3.5" />
        </Button>
        <Button type="button" variant="ghost" size="icon-sm" title="Numbered list" onMouseDown={(e) => e.preventDefault()} onClick={() => exec("insertOrderedList")}>
          <ListOrdered className="size-3.5" />
        </Button>
        <div className="mx-0.5 h-4 w-px bg-border" />
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          title="Highlight"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => exec("hiliteColor", HIGHLIGHT_COLOR)}
        >
          <Highlighter className="size-3.5" />
        </Button>
        <div className="flex items-center gap-0.5 pl-0.5">
          <Palette className="size-3.5 text-muted-foreground" />
          {TEXT_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              title={`Text colour ${c}`}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => exec("foreColor", c)}
              className="size-4 rounded-full ring-1 ring-border"
              style={{ backgroundColor: c }}
            />
          ))}
        </div>
      </div>
      <div
        ref={ref}
        id={id}
        role="textbox"
        aria-label={id}
        aria-multiline="true"
        contentEditable
        suppressContentEditableWarning
        onInput={(e) => onChange((e.target as HTMLDivElement).innerHTML)}
        className="min-h-28 w-full rounded-b-md border border-input bg-transparent px-3 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 [&_*]:max-w-full [&_ol]:list-decimal [&_ol]:pl-5 [&_ul]:list-disc [&_ul]:pl-5"
      />
      {wordLimit && (
        <p className={cn("mt-1 text-right text-xs tabular-nums", over ? "text-destructive" : near ? "text-[#9c6b25]" : "text-muted-foreground")}>
          {count} / {wordLimit} words
        </p>
      )}
    </div>
  );
}
