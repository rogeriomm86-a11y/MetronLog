import { Fragment, type ReactNode } from "react";

import { cn } from "@/lib/utils";

/** **negrito** -> <strong>, sem HTML vindo do modelo. */
const renderInline = (text: string): ReactNode[] =>
  text.split(/(\*\*[^*]+\*\*)/g).map((part, index) =>
    part.startsWith("**") && part.endsWith("**") && part.length > 4 ? (
      <strong key={index} className="font-semibold text-foreground">
        {part.slice(2, -2)}
      </strong>
    ) : (
      <Fragment key={index}>{part}</Fragment>
    ),
  );

/** Markdown mínimo da resposta: parágrafos, listas "-" e "1." e negrito. */
const renderMarkdown = (text: string): ReactNode[] => {
  const blocks: ReactNode[] = [];
  let list: { ordered: boolean; items: string[] } | null = null;

  const flushList = () => {
    if (!list) return;
    const Tag = list.ordered ? "ol" : "ul";
    blocks.push(
      <Tag
        key={blocks.length}
        className={cn("space-y-1 pl-4", list.ordered ? "list-decimal" : "list-disc")}
      >
        {list.items.map((item, index) => (
          <li key={index}>{renderInline(item)}</li>
        ))}
      </Tag>,
    );
    list = null;
  };

  for (const rawLine of text.split("\n")) {
    const line = rawLine.trim();
    const bullet = /^[-*•]\s+(.*)$/.exec(line);
    const numbered = /^\d+[.)]\s+(.*)$/.exec(line);
    if (bullet || numbered) {
      const ordered = Boolean(numbered);
      if (list && list.ordered !== ordered) flushList();
      list ??= { ordered, items: [] };
      list.items.push((bullet ?? numbered)![1]);
      continue;
    }
    flushList();
    if (line) blocks.push(<p key={blocks.length}>{renderInline(line.replace(/^#+\s*/, ""))}</p>);
  }
  flushList();
  return blocks;
};

type AssistantMessageProps = { role: "user" | "assistant"; content: string; pending?: boolean };

export const AssistantMessage = ({ role, content, pending }: AssistantMessageProps) => {
  if (role === "user") {
    return (
      <div className="ml-auto max-w-[85%] whitespace-pre-wrap break-words rounded-2xl rounded-br-md bg-primary px-3.5 py-2 text-[13px] leading-relaxed text-primary-foreground">
        {content}
      </div>
    );
  }

  return (
    <div className="mr-auto max-w-[92%] space-y-2 break-words rounded-2xl rounded-bl-md border border-border bg-card px-3.5 py-2.5 text-[13px] leading-relaxed text-foreground/90">
      {content ? (
        renderMarkdown(content)
      ) : pending ? (
        <span className="flex items-center gap-1 py-1" aria-label="Digitando">
          {[0, 150, 300].map((delay) => (
            <span
              key={delay}
              className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted-foreground/60"
              style={{ animationDelay: `${delay}ms` }}
            />
          ))}
        </span>
      ) : null}
    </div>
  );
};
