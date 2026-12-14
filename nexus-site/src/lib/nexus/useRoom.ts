import { useCallback, useEffect, useRef, useState } from "react";
import { getMe, loadRoom, mutate, sayHello, sendPresence, subscribe, uid, type Me, type Room } from "./store";

export type Peer = { tabId: string; name: string; at: number };

export function useRoom(roomId: string) {
  const [room, setRoom] = useState<Room | null | undefined>(undefined);
  const [me, setMeState] = useState<Me | null | undefined>(undefined);
  const [peers, setPeers] = useState<Record<string, Peer>>({});
  const meRef = useRef<Me | null>(null);

  useEffect(() => {
    setRoom(loadRoom(roomId));
    const m = getMe(roomId);
    meRef.current = m;
    setMeState(m);
  }, [roomId]);

  const identify = useCallback((m: Me) => {
    meRef.current = m;
    setMeState(m);
  }, []);

  // Sync + presence once we know who we are.
  useEffect(() => {
    if (!me || !room) return;
    const unsub = subscribe(roomId, me.tabId, {
      onRoom: setRoom,
      onPresence: (tabId, name, at, leaving) =>
        setPeers((p) => {
          const n = { ...p };
          if (leaving) delete n[tabId];
          else n[tabId] = { tabId, name, at: Date.now() || at };
          return n;
        }),
      onHello: () => sendPresence(roomId, me),
    });
    sayHello(roomId, me);
    sendPresence(roomId, me);
    const beat = setInterval(() => {
      sendPresence(roomId, me);
      setPeers((p) => {
        const cutoff = Date.now() - 9000;
        const n = Object.fromEntries(Object.entries(p).filter(([, v]) => v.at > cutoff));
        return Object.keys(n).length === Object.keys(p).length ? p : n;
      });
    }, 3000);
    const bye = () => sendPresence(roomId, me, true);
    window.addEventListener("pagehide", bye);
    // Announce arrival once per tab session.
    const flag = `nexus:announced:${roomId}:${me.tabId}`;
    if (!sessionStorage.getItem(flag)) {
      sessionStorage.setItem(flag, "1");
      if (room.hostId !== me.tabId || room.chat.length > 1) {
        const r = mutate(roomId, me.tabId, (x) => {
          x.chat.push({ id: uid(), kind: "system", name: "NEXUS", text: `${me.name} joined the room.`, at: Date.now() });
        });
        if (r) setRoom(r);
      }
    }
    return () => {
      bye();
      unsub();
      clearInterval(beat);
      window.removeEventListener("pagehide", bye);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomId, me?.tabId, room === null || room === undefined]);

  const update = useCallback(
    (fn: (r: Room) => void) => {
      const m = meRef.current;
      if (!m) return;
      const r = mutate(roomId, m.tabId, fn);
      if (r) setRoom(r);
    },
    [roomId],
  );

  return { room, me, peers: Object.values(peers), identify, update, isHost: !!me && !!room && room.hostId === me.tabId };
}
