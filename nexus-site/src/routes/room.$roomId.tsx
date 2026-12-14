import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { Copy, LogOut, Crown } from "lucide-react";
import { toast } from "sonner";
import { FormShell, fieldCls, labelCls, primaryBtn } from "@/components/nexus/FormShell";
import { Player, type PlayerApi } from "@/components/nexus/Player";
import { ChatPanel, MomentsPanel, QueuePanel, Reactions } from "@/components/nexus/Panels";
import { hasBroadcast, lastName, setMe, THEMES, uid, type ThemeId } from "@/lib/nexus/store";
import { useRoom } from "@/lib/nexus/useRoom";

export const Route = createFileRoute("/room/$roomId")({
  head: () => ({
    meta: [
      { title: "Watch room — NEXUS" },
      { name: "description", content: "A NEXUS watch room." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Watch room — NEXUS" },
      { property: "og:description", content: "Join a shared cinema room." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: RoomPage,
});

function RoomPage() {
  const { roomId } = Route.useParams();
  const id = roomId.toUpperCase();
  const { room, me, peers, identify, update, isHost } = useRoom(id);
  const navigate = useNavigate();
  const api = useRef<PlayerApi | null>(null);
  const [dur, setDur] = useState(0);
  const [tab, setTab] = useState<"chat" | "queue" | "moments">("chat");
  const [name, setName] = useState("");
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => setName(lastName()), []);
  const onTick = useCallback((_t: number, d: number) => setDur((p) => (Math.abs(p - d) > 0.5 ? d : p)), []);

  if (room === undefined || me === undefined) {
    return <main className="surface-dark min-h-screen bg-background" aria-busy="true" />;
  }
  if (room === null) {
    return (
      <FormShell eyebrow={`ROOM ${id}`} title="This room isn't here">
        <p className="leading-relaxed text-muted-foreground">
          No room with this ID is saved in this browser. If the link came from another device, it can't be opened here — rooms live only in the browser that created them.
        </p>
        <div className="mt-8 flex gap-4">
          <Link to="/create" className={primaryBtn}>CREATE A ROOM</Link>
          <Link to="/join" className="rounded-sm border border-border px-7 py-3.5 font-label text-xs tracking-[0.2em]">JOIN ANOTHER</Link>
        </div>
      </FormShell>
    );
  }
  if (me === null) {
    return (
      <FormShell eyebrow={`ROOM ${room.id}`} title={room.name}>
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            if (!name.trim()) return setErr("Please enter your display name.");
            identify(setMe(room.id, name.trim().slice(0, 24)));
          }}
          className="space-y-6"
        >
          <p className="text-muted-foreground">Hosted by {room.hostName}. Choose a name to take your seat.</p>
          <label className="block">
            <span className={labelCls}>YOUR DISPLAY NAME</span>
            <input className={fieldCls} value={name} onChange={(e) => setName(e.target.value)} maxLength={24} />
          </label>
          {err && <p role="alert" className="text-sm text-pink">{err}</p>}
          <button className={primaryBtn}>TAKE A SEAT</button>
        </form>
      </FormShell>
    );
  }

  const link = `${window.location.origin}/room/${room.id}`;
  const copy = async (text: string, what: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(`${what} copied`);
    } catch {
      toast.error(`Couldn't copy. ${what}: ${text}`);
    }
  };
  const everyone = [{ tabId: me.tabId, name: me.name }, ...peers.filter((p) => p.tabId !== me.tabId)];
  const tabs = [["chat", "Chat"], ["queue", `Queue (${room.queue.length})`], ["moments", "Moments"]] as const;

  return (
    <div className={`theme-${room.theme} min-h-screen bg-background text-foreground`}>
      <header className="border-b border-border">
        <div className="mx-auto grid max-w-[1600px] grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 md:px-6">
          <div className="flex min-w-0 items-center gap-4">
            <Link to="/" className="shrink-0 font-label text-sm tracking-[0.35em]">NEXUS</Link>
            <span className="hidden h-5 w-px bg-border sm:block" />
            <div className="min-w-0">
              <h1 className="truncate font-display text-xl leading-tight">{room.name}</h1>
              <p className="truncate text-xs text-muted-foreground">
                You are {me.name}{isHost ? " · host" : ""} · {everyone.length} {everyone.length === 1 ? "tab" : "tabs"} here
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <ul className="hidden -space-x-2 md:flex" aria-label="Present in this browser">
              {everyone.slice(0, 6).map((p) => (
                <li key={p.tabId} title={`${p.name}${p.tabId === room.hostId ? " (host)" : ""}`} className="relative grid h-8 w-8 place-items-center rounded-full bg-secondary text-xs font-bold text-secondary-foreground ring-2 ring-background">
                  {p.name.slice(0, 1).toUpperCase()}
                  {p.tabId === room.hostId && <Crown aria-label="host" className="absolute -top-2 h-3 w-3 text-highlight" />}
                  <span className="absolute -right-0.5 -bottom-0.5 h-2.5 w-2.5 rounded-full bg-highlight ring-2 ring-background" />
                </li>
              ))}
            </ul>
            <select
              aria-label="Room theme"
              disabled={!isHost}
              value={room.theme}
              onChange={(e) => update((x) => {
                x.theme = e.target.value as ThemeId;
                x.chat.push({ id: uid(), kind: "system", name: "NEXUS", text: `Theme changed to ${THEMES.find((t) => t.id === x.theme)?.name}`, at: Date.now() });
              })}
              className="hidden rounded-sm border border-border bg-card px-2 py-2 text-xs lg:block disabled:opacity-60"
            >
              {THEMES.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
            <button onClick={() => copy(link, "Invite link")} className="inline-flex items-center gap-2 rounded-sm border border-border px-3 py-2 text-xs hover:bg-muted">
              <Copy className="h-3.5 w-3.5" /> <span className="hidden sm:inline">Invite</span>
            </button>
            <button onClick={() => copy(room.id, "Room ID")} className="hidden rounded-sm border border-border px-3 py-2 font-label text-xs tracking-widest hover:bg-muted sm:block" aria-label={`Copy room ID ${room.id}`}>
              {room.id}
            </button>
            <button
              onClick={() => {
                update((x) => void x.chat.push({ id: uid(), kind: "system", name: "NEXUS", text: `${me.name} left the room.`, at: Date.now() }));
                navigate({ to: "/" });
              }}
              className="inline-flex items-center gap-2 rounded-sm bg-primary px-3 py-2 text-xs text-primary-foreground"
            >
              <LogOut className="h-3.5 w-3.5" /> <span className="hidden sm:inline">Leave</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-[1600px] gap-5 p-4 md:p-6 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="min-w-0">
          <Player
            room={room}
            me={me}
            isHost={isHost}
            update={update}
            apiRef={api}
            onTick={onTick}
            timeline={<Reactions room={room} me={me} update={update} api={api} duration={dur} />}
          />
          <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
            {hasBroadcast() ? "Synced with other tabs of this browser." : "Synced with other tabs through browser storage."} Rooms are saved on this device only — friends on other devices can't join this version.
          </p>
        </div>
        <aside className="flex h-[70vh] min-h-[28rem] flex-col overflow-hidden rounded-sm border border-border bg-card lg:h-[calc(100vh-7.5rem)]">
          <div role="tablist" aria-label="Room panels" className="grid grid-cols-3 border-b border-border">
            {tabs.map(([k, l]) => (
              <button
                key={k}
                role="tab"
                aria-selected={tab === k}
                onClick={() => setTab(k)}
                className={`border-b-2 py-3 font-label text-[0.65rem] tracking-[0.2em] ${tab === k ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"}`}
              >
                {l.toUpperCase()}
              </button>
            ))}
          </div>
          <div role="tabpanel" className="min-h-0 flex-1">
            {tab === "chat" && <ChatPanel room={room} me={me} update={update} />}
            {tab === "queue" && <QueuePanel room={room} me={me} update={update} isHost={isHost} />}
            {tab === "moments" && <MomentsPanel room={room} me={me} update={update} api={api} />}
          </div>
        </aside>
      </main>
    </div>
  );
}
