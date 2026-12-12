import type { ReactNode } from "react";

interface BadgeProps {
  children: ReactNode;
}

export function Badge({ children }: BadgeProps) {
  return (
    <span className="rounded-md bg-surface-muted px-2.5 py-1 font-mono text-xs font-medium text-ink-muted whitespace-nowrap">
      {children}
    </span>
  );
}
