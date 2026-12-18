"use client";

import { useState } from "react";

type Props = {
  targetId: string;
  firstHiddenId: string;
  href: string;
  hidden: number;
  shown: number;
  total: number;
  className?: string;
  noteClassName?: string;
  buttonClassName?: string;
};

/** Shows the rest of the call list. Without JavaScript the link reloads the page with every row. */
export function ShowMore({ targetId, firstHiddenId, href, hidden, shown, total, className, noteClassName, buttonClassName }: Props) {
  const [open, setOpen] = useState(false);
  if (open) return null;
  const fmt = (n: number) => n.toLocaleString("en-US");
  return (
    <p className={className}>
      <span className={noteClassName}>
        Showing the first {fmt(shown)} of {fmt(total)}. Print and the CSV always have every home.
      </span>{" "}
    <a
      href={href}
      className={buttonClassName}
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
      Show {fmt(hidden)} more {hidden === 1 ? "home" : "homes"}
    </a>
    </p>
  );
}
