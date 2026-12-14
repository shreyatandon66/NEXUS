// Browser-local room store: localStorage persistence + BroadcastChannel / storage-event sync.
export type ThemeId = "velvet" | "rose" | "midnight" | "golden";
export const THEMES: { id: ThemeId; name: string; note: string }[] = [
  { id: "velvet", name: "Velvet Theatre", note: "Chocolate & antique gold" },
  { id: "rose", name: "Rose Library", note: "Cream & dusty rose" },
  { id: "midnight", name: "Midnight Cinema", note: "Deep brown & muted rose" },
  { id: "golden", name: "Golden Hour", note: "Beige & mustard" },
];

export type Playback = {
  videoId: string | null;
  title: string | null;
  playing: boolean;
  position: number; // seconds at updatedAt
  updatedAt: number;
  updatedBy: string; // tab id
};
export type QueueItem = { id: string; videoId: string; title: string | null; by: string; votes: string[]; addedAt: number };
export type ChatMsg = { id: string; kind: "user" | "system"; name: string; text: string; at: number };
export type Reaction = { id: string; videoId: string; t: number; emoji: string; name: string; at: number };
export type Bookmark = { id: string; videoId: string; t: number; note: string; name: string; at: number };
export type Room = {
  id: string;
  name: string;
  theme: ThemeId;
  hostId: string;
  hostName: string;
  createdAt: number;
  playback: Playback;
  queue: QueueItem[];
  chat: ChatMsg[];
  reactions: Reaction[];
  bookmarks: Bookmark[];
  rev: number;
};
export type Me = { tabId: string; name: string };

const roomKey = (id: string) => `nexus:room:${id}`;
const INDEX_KEY = "nexus:rooms";
const meKey = (roomId: string) => `nexus:me:${roomId}`;

export const uid = (n = 10) => {
  const a = crypto.getRandomValues(new Uint8Array(n));
  return Array.from(a, (b) => "abcdefghijkmnpqrstuvwxyz23456789"[b % 32]).join("");
};
export const newRoomId = () => uid(6).toUpperCase();
export const ROOM_ID_RE = /^[A-Z0-9]{6}$/;

function safeParse<T>(raw: string | null): T | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function loadRoom(id: string): Room | null {
  try {
    const r = safeParse<Room>(localStorage.getItem(roomKey(id)));
    if (!r || typeof r.id !== "string" || !r.playback) return null;
    return { ...r, queue: r.queue ?? [], chat: r.chat ?? [], reactions: r.reactions ?? [], bookmarks: r.bookmarks ?? [] };
  } catch {
    return null;
  }
}

export function listRooms(): { id: string; name: string; at: number }[] {
  try {
    return safeParse<{ id: string; name: string; at: number }[]>(localStorage.getItem(INDEX_KEY)) ?? [];
  } catch {
    return [];
  }
}

function saveRoom(r: Room) {
  localStorage.setItem(roomKey(r.id), JSON.stringify(r));
  const idx = listRooms().filter((x) => x.id !== r.id);
  idx.unshift({ id: r.id, name: r.name, at: Date.now() });
  localStorage.setItem(INDEX_KEY, JSON.stringify(idx.slice(0, 12)));
}

export function getMe(roomId: string): Me | null {
  try {
    return safeParse<Me>(sessionStorage.getItem(meKey(roomId)));
  } catch {
    return null;
  }
}
export function setMe(roomId: string, name: string): Me {
  const me: Me = getMe(roomId) ?? { tabId: uid(), name };
  me.name = name;
  sessionStorage.setItem(meKey(roomId), JSON.stringify(me));
  localStorage.setItem("nexus:lastName", name);
  return me;
}
export const lastName = () => {
  try {
    return localStorage.getItem("nexus:lastName") ?? "";
  } catch {
    return "";
  }
};

export function createRoom(name: string, displayName: string, theme: ThemeId): { room: Room; me: Me } {
  let id = newRoomId();
  while (loadRoom(id)) id = newRoomId();
  const me = setMe(id, displayName);
  const now = Date.now();
  const room: Room = {
    id,
    name,
    theme,
    hostId: me.tabId,
    hostName: displayName,
    createdAt: now,
    playback: { videoId: null, title: null, playing: false, position: 0, updatedAt: now, updatedBy: me.tabId },
    queue: [],
    chat: [{ id: uid(), kind: "system", name: "NEXUS", text: `${displayName} opened the room.`, at: now }],
    reactions: [],
    bookmarks: [],
    rev: 1,
  };
  saveRoom(room);
  return { room, me };
}

// ---- sync ----
type Msg =
  | { type: "rev"; roomId: string; from: string; rev: number }
  | { type: "presence"; roomId: string; from: string; name: string; at: number; leaving?: boolean }
  | { type: "hello"; roomId: string; from: string };

const channels = new Map<string, BroadcastChannel>();
function channel(roomId: string): BroadcastChannel | null {
  if (typeof BroadcastChannel === "undefined") return null;
  let c = channels.get(roomId);
  if (!c) {
    c = new BroadcastChannel(`nexus:${roomId}`);
    channels.set(roomId, c);
  }
  return c;
}
export const hasBroadcast = () => typeof BroadcastChannel !== "undefined";

/** Applies fn to the freshest stored copy, bumps rev, saves, and notifies other tabs. */
export function mutate(roomId: string, from: string, fn: (r: Room) => void): Room | null {
  const r = loadRoom(roomId);
  if (!r) return null;
  fn(r);
  r.rev += 1;
  saveRoom(r); // fires `storage` in other tabs (fallback path)
  channel(roomId)?.postMessage({ type: "rev", roomId, from, rev: r.rev } satisfies Msg);
  return r;
}

export function sendPresence(roomId: string, me: Me, leaving = false) {
  channel(roomId)?.postMessage({ type: "presence", roomId, from: me.tabId, name: me.name, at: Date.now(), leaving } satisfies Msg);
}
export function sayHello(roomId: string, me: Me) {
  channel(roomId)?.postMessage({ type: "hello", roomId, from: me.tabId } satisfies Msg);
}

export function subscribe(
  roomId: string,
  myTab: string,
  handlers: { onRoom: (r: Room) => void; onPresence: (tab: string, name: string, at: number, leaving: boolean) => void; onHello: () => void },
): () => void {
  let lastRev = 0;
  const refresh = (rev?: number) => {
    if (rev !== undefined && rev <= lastRev) return;
    const r = loadRoom(roomId);
    if (r && r.rev > lastRev) {
      lastRev = r.rev;
      handlers.onRoom(r);
    }
  };
  const c = channel(roomId);
  const onMsg = (e: MessageEvent<Msg>) => {
    const m = e.data;
    if (!m || m.roomId !== roomId || m.from === myTab) return;
    if (m.type === "rev") refresh(m.rev);
    else if (m.type === "presence") handlers.onPresence(m.from, m.name, m.at, !!m.leaving);
    else if (m.type === "hello") handlers.onHello();
  };
  const onStorage = (e: StorageEvent) => {
    if (e.key === roomKey(roomId)) refresh();
  };
  c?.addEventListener("message", onMsg);
  window.addEventListener("storage", onStorage);
  return () => {
    c?.removeEventListener("message", onMsg);
    window.removeEventListener("storage", onStorage);
  };
}

/** Where playback should be right now, extrapolated from the last shared update. */
export function livePosition(p: Playback, now = Date.now()): number {
  return p.playing ? p.position + (now - p.updatedAt) / 1000 : p.position;
}

/** Accepts a bare room ID or any URL containing /room/<ID>. */
export function extractRoomId(input: string): string | null {
  const raw = input.trim();
  const m = raw.match(/room\/([A-Za-z0-9]{6})/);
  const id = (m?.[1] ?? raw).toUpperCase();
  return ROOM_ID_RE.test(id) ? id : null;
}

/** Next item to play: most votes first, ties keep queue order. */
export function pickNext(queue: QueueItem[]): QueueItem | undefined {
  return [...queue].sort((a, b) => b.votes.length - a.votes.length)[0];
}
