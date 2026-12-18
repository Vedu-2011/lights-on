"use client";

import { useState } from "react";

type Props = { targetId: string; firstHiddenId: string; href: string; hidden: number; className?: string };

/** Shows the rest of the call list. Without JavaScript the link reloads the page with every row. */
export function ShowMore({ targetId, firstHiddenId, href, hidden, className }: Props) {
  const [open, setOpen] = useState(false);
  if (open) return null;
  return (
    <a
      href={href}
      className={className}
      onClick={(e) => {
        const target = document.getElementById(targetId);
        if (!target) return;
        e.preventDefault();
        target.dataset.limited = "false";
        setOpen(true);
        const first = document.getElementById(firstHiddenId);
        first?.focus();
      }}
    >
      Show {hidden.toLocaleString("en-US")} more {hidden === 1 ? "home" : "homes"}
    </a>
  );
}
