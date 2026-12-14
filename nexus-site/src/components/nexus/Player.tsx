import { useEffect, useRef, useState, type RefObject } from "react";
import { Pause, Play, SkipForward } from "lucide-react";
import { livePosition, pickNext, uid, type Me, type Room } from "@/lib/nexus/store";
import { formatTime, loadYouTubeApi, parseYouTubeId, ytErrorMessage, type YTPlayer } from "@/lib/nexus/youtube";

export type PlayerApi = { time: () => number; duration: () => number; seekLocal: (t: number) => void };

type Props = {
  room: Room;
  me: Me;
  isHost: boolean;
  update: (fn: (r: Room) => void) => void;
  apiRef: RefObject<PlayerApi | null>;
  onTick: (t: number, d: number) => void;
  timeline: React.ReactNode;
};

export function Player({ room, me, isHost, update, apiRef, onTick, timeline }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const player = useRef<YTPlayer | null>(null);
  const [ready, setReady] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [cur, setCur] = useState(0);
  const [dur, setDur] = useState(0);
  const [needsTap, setNeedsTap] = useState(false);
  const loadedId = useRef<string | null>(null);
  const roomRef = useRef(room);
  roomRef.current = room;
  const pb = room.playback;

  // Create the player once.
  useEffect(() => {
    let cancelled = false;
    loadYouTubeApi()
      .then(() => {
        if (cancelled || !host.current || !window.YT) return;
        const el = document.createElement("div");
        host.current.appendChild(el);
        player.current = new window.YT.Player(el, {
          width: "100%",
          height: "100%",
          playerVars: { controls: 0, disablekb: 1, rel: 0, modestbranding: 1, playsinline: 1 },
          events: {
            onReady: () => setReady(true),
            onError: (e: { data: number }) => setErr(ytErrorMessage(e.data)),
            onStateChange: (e: { data: number }) => {
              if (e.data === 1) setNeedsTap(false);
              if (e.data === 0) onEnded();
            },
          },
        });
      })
      .catch((e: Error) => setErr(e.message));
    return () => {
      cancelled = true;
      player.current?.destroy();
      player.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onEnded = () => {
    const r = roomRef.current;
    if (r.hostId !== me.tabId) return;
    const next = pickNext(r.queue);
    if (!next) {
      update((x) => {
        x.playback = { ...x.playback, playing: false, position: 0, updatedAt: Date.now(), updatedBy: me.tabId };
      });
      return;
    }
    playItem(next.id);
  };

  const playItem = (itemId: string) =>
    update((x) => {
      const it = x.queue.find((q) => q.id === itemId);
      if (!it) return;
      x.queue = x.queue.filter((q) => q.id !== itemId);
      x.playback = { videoId: it.videoId, title: it.title, playing: true, position: 0, updatedAt: Date.now(), updatedBy: "" };
      x.chat.push({ id: uid(), kind: "system", name: "NEXUS", text: `Now playing: ${it.title ?? it.videoId}`, at: Date.now() });
    });

  // Apply shared playback state to this tab's player.
  useEffect(() => {
    const p = player.current;
    if (!ready || !p) return;
    if (!pb.videoId) return;
    const target = livePosition(pb);
    if (loadedId.current !== pb.videoId) {
      setErr(null);
      loadedId.current = pb.videoId;
      if (pb.playing) p.loadVideoById({ videoId: pb.videoId, startSeconds: target });
      else p.cueVideoById({ videoId: pb.videoId, startSeconds: target });
      if (pb.playing) setTimeout(() => player.current && player.current.getPlayerState() !== 1 && setNeedsTap(true), 2500);
      return;
    }
    if (pb.updatedBy === me.tabId) return;
    if (Math.abs(p.getCurrentTime() - target) > 1.2) p.seekTo(target, true);
    if (pb.playing) {
      p.playVideo();
      setTimeout(() => player.current && player.current.getPlayerState() !== 1 && setNeedsTap(true), 2500);
    } else p.pauseVideo();
  }, [ready, pb.videoId, pb.playing, pb.position, pb.updatedAt, pb.updatedBy, me.tabId]);

  // Progress.
  useEffect(() => {
    const t = setInterval(() => {
      const p = player.current;
      if (!p || !ready) return;
      const c = p.getCurrentTime() || 0;
      const d = p.getDuration() || 0;
      setCur(c);
      setDur(d);
      onTick(c, d);
      const r = roomRef.current;
      if (!r.playback.title && r.playback.videoId && r.hostId === me.tabId) {
        const title = p.getVideoData?.()?.title;
        if (title) update((x) => void (x.playback.title = title));
      }
    }, 500);
    return () => clearInterval(t);
  }, [ready, onTick, update, me.tabId]);

  apiRef.current = {
    time: () => player.current?.getCurrentTime() ?? 0,
    duration: () => player.current?.getDuration() ?? 0,
    seekLocal: (t) => player.current?.seekTo(t, true),
  };

  const share = (playing: boolean, position: number) =>
    update((x) => {
      x.playback = { ...x.playback, playing, position, updatedAt: Date.now(), updatedBy: me.tabId };
    });

  const toggle = () => {
    const p = player.current;
    if (!p) return;
    const t = p.getCurrentTime();
    if (pb.playing) {
      p.pauseVideo();
      share(false, t);
    } else {
      p.playVideo();
      share(true, t);
    }
  };
  const seek = (t: number) => {
    player.current?.seekTo(t, true);
    share(pb.playing, t);
  };

  const [url, setUrl] = useState("");
  const [urlErr, setUrlErr] = useState<string | null>(null);
  const putOn = (e: React.FormEvent) => {
    e.preventDefault();
    const id = parseYouTubeId(url);
    if (!id) return setUrlErr("Paste a YouTube watch, youtu.be or embed link.");
    setUrlErr(null);
    setUrl("");
    update((x) => {
      x.playback = { videoId: id, title: null, playing: true, position: 0, updatedAt: Date.now(), updatedBy: "" };
      x.chat.push({ id: uid(), kind: "system", name: "NEXUS", text: `${me.name} put on a new video.`, at: Date.now() });
    });
  };

  const next = pickNext(room.queue);

  return (
    <section aria-label="Player" className="flex flex-col gap-3">
      <div className="relative aspect-video overflow-hidden rounded-sm bg-[color-mix(in_oklab,var(--night)_92%,black)] ring-1 ring-border">
        <div ref={host} className="absolute inset-0 [&>iframe]:h-full [&>iframe]:w-full" />
        {!pb.videoId && (
          <div className="surface-dark absolute inset-0 flex flex-col items-center justify-center gap-3 bg-background p-6 text-center text-foreground">
            <p className="font-label text-xs tracking-[0.3em] text-highlight">THE SCREEN IS DARK</p>
            <p className="font-display text-3xl">Nothing is playing yet.</p>
            <p className="max-w-sm text-sm text-muted-foreground">
              {isHost ? "Paste a YouTube link below to start, or add a few to the queue." : "Suggest something in the queue — the host can put it on."}
            </p>
          </div>
        )}
        {err && (
          <div role="alert" className="surface-dark absolute inset-x-0 bottom-0 bg-background/95 p-4 text-sm text-foreground">
            {err}
          </div>
        )}
        {needsTap && !err && (
          <button onClick={() => { player.current?.playVideo(); setNeedsTap(false); }} className="surface-dark absolute inset-0 flex items-center justify-center bg-background/70 font-label text-sm tracking-[0.25em] text-foreground">
            <span className="rounded-sm bg-primary px-6 py-3 text-primary-foreground">TAP TO JOIN PLAYBACK</span>
          </button>
        )}
      </div>

      <div className="rounded-sm border border-border bg-card p-4">
        <div className="flex items-center gap-4">
          <button onClick={toggle} disabled={!pb.videoId || !ready} aria-label={pb.playing ? "Pause for everyone" : "Play for everyone"} className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
            {pb.playing ? <Pause className="h-5 w-5" /> : <Play className="ml-0.5 h-5 w-5" />}
          </button>
          <div className="min-w-0 flex-1">
            <p className="truncate font-display text-lg">{pb.title ?? (pb.videoId ? "Untitled video" : "No video")}</p>
            <div className="mt-1 flex items-center gap-3">
              <span className="w-12 text-xs tabular-nums text-muted-foreground">{formatTime(cur)}</span>
              <input type="range" aria-label="Seek" min={0} max={Math.max(dur, 1)} step={1} value={Math.min(cur, dur || 1)} disabled={!dur} onChange={(e) => seek(Number(e.target.value))} className="h-1 flex-1 accent-[var(--primary)]" />
              <span className="w-12 text-right text-xs tabular-nums text-muted-foreground">{formatTime(dur)}</span>
            </div>
          </div>
          {isHost && next && (
            <button onClick={() => playItem(next.id)} aria-label="Skip to next in queue" className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-border hover:bg-muted">
              <SkipForward className="h-4 w-4" />
            </button>
          )}
        </div>
        {timeline}
        {isHost && (
          <form onSubmit={putOn} className="mt-4 flex gap-2" noValidate>
            <label className="sr-only" htmlFor="puton">YouTube link to play now</label>
            <input id="puton" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="Play now: paste a YouTube link" className="min-w-0 flex-1 rounded-sm border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring" />
            <button className="shrink-0 rounded-sm bg-primary px-4 font-label text-[0.65rem] tracking-[0.2em] text-primary-foreground">PLAY NOW</button>
          </form>
        )}
        {urlErr && <p role="alert" className="mt-2 text-xs text-destructive">{urlErr}</p>}
      </div>
    </section>
  );
}
