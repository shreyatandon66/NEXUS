import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { FormShell, fieldCls, labelCls, primaryBtn } from "@/components/nexus/FormShell";
import { createRoom, lastName, THEMES, type ThemeId } from "@/lib/nexus/store";

export const Route = createFileRoute("/create")({
  head: () => ({
    meta: [
      { title: "Create a room — NEXUS" },
      { name: "description", content: "Open a NEXUS watch room, pick a theme and share the invitation link." },
      { property: "og:title", content: "Create a room — NEXUS" },
      { property: "og:description", content: "Open a NEXUS watch room." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: CreatePage,
});

function CreatePage() {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [room, setRoom] = useState("");
  const [theme, setTheme] = useState<ThemeId>("velvet");
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => setName(lastName()), []);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return setErr("Please enter your display name.");
    if (name.trim().length > 24) return setErr("Display names can be up to 24 characters.");
    if (!room.trim()) return setErr("Please give the room a name.");
    try {
      const { room: r } = createRoom(room.trim().slice(0, 48), name.trim(), theme);
      navigate({ to: "/room/$roomId", params: { roomId: r.id } });
    } catch {
      setErr("This browser blocked saving the room (storage may be full or disabled).");
    }
  };

  return (
    <FormShell eyebrow="OPEN THE DOORS" title="Create a room">
      <form onSubmit={submit} className="space-y-7" noValidate>
        <label className="block">
          <span className={labelCls}>YOUR DISPLAY NAME</span>
          <input className={fieldCls} value={name} onChange={(e) => setName(e.target.value)} maxLength={24} placeholder="e.g. Meera" />
        </label>
        <label className="block">
          <span className={labelCls}>ROOM NAME</span>
          <input className={fieldCls} value={room} onChange={(e) => setRoom(e.target.value)} maxLength={48} placeholder="e.g. Friday matinee" />
        </label>
        <fieldset>
          <legend className={labelCls}>ROOM THEME</legend>
          <div className="mt-3 grid grid-cols-2 gap-3">
            {THEMES.map((t) => (
              <label key={t.id} className={`theme-${t.id} cursor-pointer rounded-sm border bg-background p-4 text-foreground transition has-[:checked]:border-primary has-[:checked]:ring-2 has-[:checked]:ring-primary has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ring`}>
                <input type="radio" name="theme" value={t.id} checked={theme === t.id} onChange={() => setTheme(t.id)} className="sr-only" />
                <span className="flex gap-1.5" aria-hidden>
                  <span className="h-3 w-3 rounded-full bg-primary" /><span className="h-3 w-3 rounded-full bg-accent" /><span className="h-3 w-3 rounded-full bg-card ring-1 ring-border" />
                </span>
                <span className="mt-3 block font-display text-xl">{t.name}</span>
                <span className="block text-xs text-muted-foreground">{t.note}{theme === t.id ? " · selected" : ""}</span>
              </label>
            ))}
          </div>
        </fieldset>
        {err && <p role="alert" className="text-sm text-pink">{err}</p>}
        <button type="submit" className={primaryBtn}>OPEN THE ROOM</button>
      </form>
    </FormShell>
  );
}
