import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Play, ThumbsUp, Trash2 } from "lucide-react";
import { pickNext, uid, type Me, type Room } from "@/lib/nexus/store";
import { fetchTitle, formatTime, parseYouTubeId, thumbUrl } from "@/lib/nexus/youtube";
import type { PlayerApi } from "./Player";

type Base = { room: Room; me: Me; update: (fn: (r: Room) => void) => void };
const inputCls = "min-w-0 flex-1 rounded-sm border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring";
const btnCls = "shrink-0 rounded-sm bg-primary px-4 py-2 font-label text-[0.65rem] tracking-[0.2em] text-primary-foreground disabled:opacity-40";
const clock = (at: number) => new Date(at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

export function ChatPanel({ room, me, update }: Base) {
  const [text, setText] = useState("");
  const list = useRef<HTMLOListElement>(null);
  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight });
  }, [room.chat.length]);
  const send = (e: React.FormEvent) => {
    e.preventDefault();
    const t = text.trim();
    if (!t) return;
    setText("");
    update((x) => {
      x.chat.push({ id: uid(), kind: "user", name: me.name, text: t.slice(0, 500), at: Date.now() });
      x.chat = x.chat.slice(-300);
    });
  };
  return (
    <div className="flex h-full min-h-0 flex-col">
      <ol ref={list} aria-live="polite" className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4">
        {room.chat.map((m) =>
          m.kind === "system" ? (
            <li key={m.id} className="text-center font-label text-[0.6rem] tracking-[0.2em] text-muted-foreground">
              — {m.text.toUpperCase()} · {clock(m.at)} —
            </li>
          ) : (
            <li key={m.id}>
              <p className="text-xs">
                <span className={m.name === me.name ? "font-bold text-highlight" : "font-bold"}>{m.name}</span>
                <span className="ml-2 text-muted-foreground">{clock(m.at)}</span>
              </p>
              <p className="mt-0.5 text-sm leading-relaxed break-words">{m.text}</p>
            </li>
          ),
        )}
      </ol>
      <form onSubmit={send} className="flex gap-2 border-t border-border p-3">
        <label htmlFor="chat" className="sr-only">Message</label>
        <input id="chat" value={text} onChange={(e) => setText(e.target.value)} placeholder="Say something…" maxLength={500} className={inputCls} />
        <button className={btnCls} disabled={!text.trim()}>SEND</button>
      </form>
    </div>
  );
}

export function QueuePanel({ room, me, update, isHost }: Base & { isHost: boolean }) {
  const [url, setUrl] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    const id = parseYouTubeId(url);
    if (!id) return setErr("That isn't a YouTube link we recognise. Try a watch, youtu.be or embed link.");
    if (room.queue.some((q) => q.videoId === id)) return setErr("That video is already in the queue.");
    setErr(null);
    setBusy(true);
    const title = await fetchTitle(id);
    setBusy(false);
    setUrl("");
    update((x) => {
      x.queue.push({ id: uid(), videoId: id, title, by: me.name, votes: [me.tabId], addedAt: Date.now() });
      x.chat.push({ id: uid(), kind: "system", name: "NEXUS", text: `${me.name} added ${title ?? "a video"} to the queue`, at: Date.now() });
    });
  };
  const next = pickNext(room.queue);
  const move = (i: number, d: number) =>
    update((x) => {
      const j = i + d;
      const a = x.queue[i];
      const b = x.queue[j];
      if (!a || !b) return;
      x.queue[i] = b;
      x.queue[j] = a;
    });
  return (
    <div className="flex h-full min-h-0 flex-col">
      <form onSubmit={add} className="border-b border-border p-3" noValidate>
        <div className="flex gap-2">
          <label htmlFor="q" className="sr-only">YouTube link to add</label>
          <input id="q" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="Suggest: paste a YouTube link" className={inputCls} />
          <button className={btnCls} disabled={busy}>{busy ? "…" : "ADD"}</button>
        </div>
        {err && <p role="alert" className="mt-2 text-xs text-destructive">{err}</p>}
      </form>
      {room.queue.length === 0 ? (
        <p className="p-6 text-center text-sm text-muted-foreground">The queue is empty. Suggest the next thing to watch.</p>
      ) : (
        <ol className="min-h-0 flex-1 divide-y divide-border overflow-y-auto">
          {room.queue.map((q, i) => {
            const voted = q.votes.includes(me.tabId);
            return (
              <li key={q.id} className="grid grid-cols-[5rem_minmax(0,1fr)] gap-3 p-3">
                <img src={thumbUrl(q.videoId)} alt="" loading="lazy" className="aspect-video w-20 rounded-xs object-cover" />
                <div className="min-w-0">
                  <p className="line-clamp-2 text-sm leading-snug">{q.title ?? `Video ${q.videoId}`}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    by {q.by}{next?.id === q.id ? " · up next" : ""}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-1">
                    <button
                      aria-pressed={voted}
                      aria-label={voted ? "Remove your vote" : "Vote for this"}
                      onClick={() => update((x) => {
                        const it = x.queue.find((z) => z.id === q.id);
                        if (!it) return;
                        it.votes = voted ? it.votes.filter((v) => v !== me.tabId) : [...new Set([...it.votes, me.tabId])];
                      })}
                      className={`inline-flex items-center gap-1 rounded-sm border px-2 py-1 text-xs ${voted ? "border-primary bg-primary text-primary-foreground" : "border-border hover:bg-muted"}`}
                    >
                      <ThumbsUp className="h-3 w-3" /> {q.votes.length}{voted ? " · voted" : ""}
                    </button>
                    {isHost && (
                      <>
                        <IconBtn label="Play now" onClick={() => update((x) => {
                          x.queue = x.queue.filter((z) => z.id !== q.id);
                          x.playback = { videoId: q.videoId, title: q.title, playing: true, position: 0, updatedAt: Date.now(), updatedBy: "" };
                        })}><Play className="h-3 w-3" /></IconBtn>
                        <IconBtn label="Move up" disabled={i === 0} onClick={() => move(i, -1)}><ArrowUp className="h-3 w-3" /></IconBtn>
                        <IconBtn label="Move down" disabled={i === room.queue.length - 1} onClick={() => move(i, 1)}><ArrowDown className="h-3 w-3" /></IconBtn>
                        <IconBtn label="Remove" onClick={() => update((x) => void (x.queue = x.queue.filter((z) => z.id !== q.id)))}><Trash2 className="h-3 w-3" /></IconBtn>
                      </>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      )}
      {!isHost && <p className="border-t border-border p-3 text-xs text-muted-foreground">Only the host can play, reorder or remove items. The most-voted item plays next.</p>}
    </div>
  );
}

function IconBtn({ label, children, ...rest }: { label: string; children: React.ReactNode } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button aria-label={label} title={label} className="rounded-sm border border-border p-1.5 hover:bg-muted disabled:opacity-30" {...rest}>
      {children}
    </button>
  );
}

export function MomentsPanel({ room, me, update, api }: Base & { api: React.RefObject<PlayerApi | null> }) {
  const [note, setNote] = useState("");
  const vid = room.playback.videoId;
  const marks = room.bookmarks.filter((b) => b.videoId === vid).sort((a, b) => a.t - b.t);
  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (!vid) return;
    const t = api.current?.time() ?? 0;
    update((x) => void x.bookmarks.push({ id: uid(), videoId: vid, t, note: note.trim().slice(0, 120) || "Saved moment", name: me.name, at: Date.now() }));
    setNote("");
  };
  return (
    <div className="flex h-full min-h-0 flex-col">
      <form onSubmit={save} className="flex gap-2 border-b border-border p-3">
        <label htmlFor="bm" className="sr-only">Bookmark note</label>
        <input id="bm" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Note for this moment" maxLength={120} disabled={!vid} className={inputCls} />
        <button className={btnCls} disabled={!vid}>BOOKMARK</button>
      </form>
      {marks.length === 0 ? (
        <p className="p-6 text-center text-sm text-muted-foreground">{vid ? "No saved moments for this video yet." : "Put a video on to save moments."}</p>
      ) : (
        <ol className="min-h-0 flex-1 divide-y divide-border overflow-y-auto">
          {marks.map((b) => (
            <li key={b.id} className="flex items-start gap-3 p-3">
              <button onClick={() => api.current?.seekLocal(b.t)} className="shrink-0 rounded-sm border border-border px-2 py-1 text-xs tabular-nums hover:bg-muted" aria-label={`Jump to ${formatTime(b.t)}`}>
                {formatTime(b.t)}
              </button>
              <div className="min-w-0 flex-1">
                <p className="text-sm break-words">{b.note}</p>
                <p className="text-xs text-muted-foreground">{b.name}</p>
              </div>
              <button aria-label="Delete bookmark" onClick={() => update((x) => void (x.bookmarks = x.bookmarks.filter((z) => z.id !== b.id)))} className="p-1 text-muted-foreground hover:text-foreground"><Trash2 className="h-3.5 w-3.5" /></button>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

const EMOJI = [["❤️", "Love"], ["😂", "Laugh"], ["😮", "Wow"], ["👏", "Applause"], ["😢", "Sad"], ["🔥", "Fire"]] as const;

export function Reactions({ room, me, update, api, duration }: Base & { api: React.RefObject<PlayerApi | null>; duration: number }) {
  const vid = room.playback.videoId;
  const items = room.reactions.filter((r) => r.videoId === vid);
  return (
    <div className="mt-4">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="mr-1 font-label text-[0.6rem] tracking-[0.25em] text-muted-foreground">REACT AT THIS SECOND</span>
        {EMOJI.map(([e, label]) => (
          <button
            key={e}
            disabled={!vid}
            aria-label={`React: ${label}`}
            onClick={() => vid && update((x) => void x.reactions.push({ id: uid(), videoId: vid, t: api.current?.time() ?? 0, emoji: e, name: me.name, at: Date.now() }))}
            className="rounded-sm border border-border px-2 py-1 text-base transition hover:-translate-y-0.5 hover:bg-muted disabled:opacity-40"
          >
            {e}
          </button>
        ))}
      </div>
      {vid && duration > 0 && (
        <div className="relative mt-3 h-7 rounded-sm bg-muted" aria-label="Reactions timeline" role="list">
          {items.map((r) => (
            <button
              key={r.id}
              role="listitem"
              onClick={() => api.current?.seekLocal(r.t)}
              title={`${r.name} · ${formatTime(r.t)}`}
              aria-label={`${r.name} reacted ${r.emoji} at ${formatTime(r.t)}. Jump there.`}
              className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 text-sm leading-none hover:scale-125"
              style={{ left: `${Math.min(100, (r.t / duration) * 100)}%` }}
            >
              {r.emoji}
            </button>
          ))}
          {items.length === 0 && <span className="absolute inset-0 grid place-items-center text-[0.65rem] text-muted-foreground">Reactions appear here along the timeline</span>}
        </div>
      )}
    </div>
  );
}
