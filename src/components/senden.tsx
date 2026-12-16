"use client";

import type { ReactNode } from "react";
import { useFormStatus } from "react-dom";

// Absende-Knopf, der während des Sendens gesperrt ist
export function Senden({
  children,
  wartend,
  className = "btn",
  formAction,
}: {
  children: ReactNode;
  wartend?: ReactNode;
  className?: string;
  formAction?: (fd: FormData) => void | Promise<void>;
}) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={className} disabled={pending} formAction={formAction} aria-busy={pending}>
      {pending ? (wartend ?? "Einen Moment …") : children}
    </button>
  );
}
