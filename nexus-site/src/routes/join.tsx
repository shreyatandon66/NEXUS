import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { FormShell, fieldCls, labelCls, primaryBtn } from "@/components/nexus/FormShell";
import { extractRoomId, lastName, listRooms, loadRoom, ROOM_ID_RE, setMe } from "@/lib/nexus/store";

export const Route = createFileRoute("/join")({
  head: () => ({
    meta: [
      { title: "Join a room — NEXUS" },
      { name: "description", content: "Join a NEXUS watch room by its ID or invitation link." },
      { property: "og:title", content: "Join a room — NEXUS" },
      { property: "og:description", content: "Join a NEXUS watch room." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: JoinPage,
});

function JoinPage() {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [recent, setRecent] = useState<{ id: string; name: string }[]>([]);
  useEffect(() => {
    setName(lastName());
    setRecent(listRooms().filter((r) => loadRoom(r.id)));
  }, []);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return setErr("Please enter your display name.");
    if (!code.trim()) return setErr("Please enter a room ID or paste an invitation link.");
    const id = extractRoomId(code);
    if (!id) return setErr("That doesn't look like a room ID. IDs are six letters and numbers, like K7QX2M.");
    if (!loadRoom(id)) return setErr("No room with that ID is saved in this browser. Rooms from other devices can't be joined in this version.");
    setMe(id, name.trim().slice(0, 24));
    navigate({ to: "/room/$roomId", params: { roomId: id } });
  };

  return (
    <FormShell eyebrow="TAKE A SEAT" title="Join a room">
      <form onSubmit={submit} className="space-y-7" noValidate>
        <label className="block">
          <span className={labelCls}>YOUR DISPLAY NAME</span>
          <input className={fieldCls} value={name} onChange={(e) => setName(e.target.value)} maxLength={24} />
        </label>
        <label className="block">
          <span className={labelCls}>ROOM ID OR LINK</span>
          <input className={fieldCls} value={code} onChange={(e) => setCode(e.target.value)} placeholder="K7QX2M or https://…/room/K7QX2M" />
        </label>
        {err && <p role="alert" className="text-sm text-pink">{err}</p>}
        <button type="submit" className={primaryBtn}>ENTER</button>
      </form>
      {recent.length > 0 && (
        <div className="mt-12">
          <p className={labelCls}>ROOMS IN THIS BROWSER</p>
          <ul className="mt-3 divide-y divide-border border-y border-border">
            {recent.map((r) => (
              <li key={r.id}>
                <Link to="/room/$roomId" params={{ roomId: r.id }} className="flex justify-between py-3 hover:text-highlight">
                  <span className="font-display text-xl">{r.name}</span>
                  <span className="font-label text-xs tracking-widest text-muted-foreground">{r.id}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </FormShell>
  );
}
