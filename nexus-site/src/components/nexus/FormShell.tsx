import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

export function FormShell({ eyebrow, title, children }: { eyebrow: string; title: string; children: ReactNode }) {
  return (
    <main className="surface-dark grain relative min-h-screen bg-background text-foreground">
      <div className="relative mx-auto max-w-xl px-6 py-10">
        <Link to="/" className="font-label text-sm tracking-[0.4em]">NEXUS</Link>
        <p className="mt-20 font-label text-xs tracking-[0.3em] text-highlight">{eyebrow}</p>
        <h1 className="mt-4 text-5xl md:text-6xl">{title}</h1>
        <div className="mt-10">{children}</div>
        <p className="mt-12 border-t border-border pt-6 text-xs leading-relaxed text-muted-foreground">
          Rooms are saved in this browser only. Other tabs of this browser can join and stay in sync; other devices can't.
        </p>
      </div>
    </main>
  );
}

export const fieldCls =
  "mt-2 w-full rounded-sm border border-input bg-card px-4 py-3 text-foreground placeholder:text-muted-foreground/70 focus-visible:outline-2 focus-visible:outline-ring";
export const labelCls = "font-label text-[0.7rem] tracking-[0.25em] text-muted-foreground";
export const primaryBtn =
  "rounded-sm bg-primary px-7 py-3.5 font-label text-xs tracking-[0.2em] text-primary-foreground transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring disabled:opacity-50";
