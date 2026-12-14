import { createFileRoute, Link } from "@tanstack/react-router";
import { Hero } from "@/components/nexus/Hero";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "NEXUS — Some moments are better shared" },
      { name: "description", content: "A watch room with the atmosphere of an old cinema: synced YouTube playback, chat, a voted queue and timestamped reactions." },
      { property: "og:title", content: "NEXUS — Some moments are better shared" },
      { property: "og:description", content: "A shared cinema, wherever your friends happen to be." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const FEATURES: [string, string, string][] = [
  ["Room", "Room creation", "Name a room, get a six-letter ID and an invitation link to copy."],
  ["Room", "Joining & presence", "Join by ID or link. Every tab taking part shows up, live, in the header."],
  ["Room", "Host permissions", "The person who opens the room can skip, remove and reorder the queue."],
  ["Screen", "Embedded player", "The official YouTube player, with real play, pause, seek and progress."],
  ["Screen", "Synchronised controls", "Pause in one tab and the others pause with you, at the same second."],
  ["Screen", "Rejoin session", "Refresh or come back later — the video, queue and chat are where you left them."],
  ["Talk", "Conversation", "A running chat with names, times and quiet notices when things change."],
  ["Talk", "Shared queue & voting", "Suggest what's next; one vote per person decides the order."],
  ["Talk", "Timestamped reactions", "Pin a reaction to the exact second. Click it later to return there."],
  ["Talk", "Shared bookmarks", "Mark a moment with a short note so nobody forgets the good part."],
  ["Talk", "Live presence", "See who is actually here — never invented guests."],
  ["Room", "Custom themes", "Velvet Theatre, Rose Library, Midnight Cinema or Golden Hour."],
];

const STEPS = [
  ["Open a room", "Choose a name for yourself and the evening."],
  ["Pick a mood", "Select one of four room themes."],
  ["Share the link", "Copy the invitation link or the six-letter room ID."],
  ["Put something on", "Paste a YouTube link — watch, youtu.be or embed."],
  ["Watch together", "Play, pause and seek; the room follows."],
  ["Leave a trace", "React, bookmark and talk. It's all kept for next time."],
];

function Index() {
  return (
    <main>
      <Hero />

      <section id="intro" className="mx-auto max-w-7xl px-6 py-28 md:px-12">
        <div className="grid gap-16 md:grid-cols-[1fr_1.4fr]">
          <div>
            <p className="font-label text-xs tracking-[0.3em] text-accent">I · THE PREMISE</p>
            <h2 className="mt-6 text-5xl leading-tight md:text-6xl">A room, a screen, <em>a conversation.</em></h2>
          </div>
          <div className="space-y-10 border-l border-border pl-8 md:pt-16">
            {[
              ["The room", "Every evening begins with a room: its own name, its own mood, a door you can share."],
              ["The player", "A real YouTube screen sits in the middle, large and unhurried. When the host presses pause, so does everyone."],
              ["The conversation", "Beside it, talk quietly — or react at the very second something lands."],
            ].map(([t, d]) => (
              <div key={t}>
                <h3 className="text-2xl italic">{t}</h3>
                <p className="mt-2 max-w-prose leading-relaxed text-muted-foreground">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-secondary/60 py-28">
        <div className="mx-auto max-w-7xl px-6 md:px-12">
          <div className="flex flex-wrap items-end justify-between gap-6 border-b border-foreground/30 pb-6">
            <h2 className="text-5xl md:text-6xl">What's in the room</h2>
            <p className="font-label text-xs tracking-[0.3em] text-muted-foreground">II · TWELVE DETAILS</p>
          </div>
          <ol className="grid md:grid-cols-2">
            {FEATURES.map(([tag, t, d], i) => (
              <li key={t} className="grid grid-cols-[3rem_minmax(0,1fr)] gap-4 border-b border-foreground/15 py-7 md:odd:pr-10 md:even:border-l md:even:pl-10">
                <span className="font-display text-2xl text-accent italic">{String(i + 1).padStart(2, "0")}</span>
                <div>
                  <div className="flex items-baseline gap-3">
                    <h3 className="text-2xl">{t}</h3>
                    <span className="font-label text-[0.6rem] tracking-[0.25em] text-muted-foreground">{tag.toUpperCase()}</span>
                  </div>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{d}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="how" className="surface-dark grain relative bg-background py-28 text-foreground">
        <div className="relative mx-auto max-w-7xl px-6 md:px-12">
          <p className="font-label text-xs tracking-[0.3em] text-highlight">III · HOW IT WORKS</p>
          <h2 className="mt-6 max-w-2xl text-5xl md:text-6xl">Six steps from an empty room to a full evening.</h2>
          <ol className="mt-16 grid gap-x-12 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
            {STEPS.map(([t, d], i) => (
              <li key={t} className="border-t border-border pt-6">
                <span className="font-label text-xs tracking-[0.3em] text-highlight">STEP {["I", "II", "III", "IV", "V", "VI"][i]}</span>
                <h3 className="mt-3 text-3xl">{t}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{d}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-6 py-28 md:px-12">
        <div className="grid items-center gap-12 md:grid-cols-[1.3fr_1fr]">
          <div>
            <h2 className="text-5xl leading-tight md:text-7xl">The lights are low. <em className="text-accent">Pull up a chair.</em></h2>
            <Link to="/create" className="mt-10 inline-block rounded-sm bg-primary px-8 py-4 font-label text-xs tracking-[0.2em] text-primary-foreground hover:brightness-110">
              CREATE A ROOM
            </Link>
          </div>
          <aside className="border border-border p-8 text-sm leading-relaxed text-muted-foreground">
            <p className="font-label text-[0.65rem] tracking-[0.3em] text-foreground">A NOTE ON THIS VERSION</p>
            <p className="mt-4">
              Rooms are saved in this browser. Tabs of the same browser on this site stay in sync with each other;
              friends on other devices or browsers can't join yet, because there is no server connecting them.
            </p>
          </aside>
        </div>
      </section>

      <footer className="border-t border-border px-6 py-10 text-center font-label text-[0.65rem] tracking-[0.3em] text-muted-foreground">
        NEXUS · A SHARED CINEMA
      </footer>
    </main>
  );
}
