import { Link } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import hero from "@/assets/hero-crt.jpg.asset.json";

export function Hero() {
  const stage = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = stage.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const onMove = (e: PointerEvent) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const x = e.clientX / window.innerWidth - 0.5;
        const y = e.clientY / window.innerHeight - 0.5;
        el.style.transform = `scale(1.05) rotateY(${x * 2.4}deg) rotateX(${-y * 1.6}deg)`;
      });
    };
    window.addEventListener("pointermove", onMove);
    return () => {
      window.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <section className="surface-dark grain relative min-h-[100svh] overflow-hidden bg-background text-foreground">
      <div className="absolute inset-0 [perspective:1400px]">
        <div ref={stage} className="h-full w-full scale-[1.05] transition-transform duration-700 ease-out will-change-transform">
          <div className="anim-breathe relative h-full w-full">
            <img
              src={hero.url}
              alt="A vintage CRT television glowing on a walnut sideboard in a dim room"
              fetchPriority="high"
              className="h-full w-full object-cover object-[70%_center]"
            />
            <div
              aria-hidden
              className="anim-flicker pointer-events-none absolute left-[48.5%] top-[28%] h-[38%] w-[23%] rounded-[18%] bg-[repeating-linear-gradient(0deg,transparent_0,transparent_2px,color-mix(in_oklab,var(--night)_40%,transparent)_3px)] mix-blend-multiply"
            />
          </div>
        </div>
      </div>
      <div aria-hidden className="absolute inset-0 bg-linear-to-r from-background via-background/70 to-transparent md:via-background/40" />
      <div aria-hidden className="absolute inset-x-0 bottom-0 h-40 bg-linear-to-t from-background to-transparent" />

      <header className="relative z-10 mx-auto flex max-w-7xl items-center justify-between px-6 pt-8 md:px-12">
        <span className="font-label text-sm tracking-[0.4em]">NEXUS</span>
        <nav className="flex gap-6 font-label text-[0.7rem] tracking-[0.25em] text-muted-foreground">
          <a href="#how" className="hover:text-foreground">HOW IT WORKS</a>
          <Link to="/join" className="hover:text-foreground">JOIN</Link>
        </nav>
      </header>

      <div className="relative z-10 mx-auto flex min-h-[calc(100svh-6rem)] max-w-7xl flex-col justify-center px-6 pb-24 md:px-12">
        <p className="font-label text-xs tracking-[0.35em] text-highlight">A WATCH PARTY · EST. TONIGHT</p>
        <h1 className="mt-6 max-w-xl text-6xl leading-[0.95] font-medium md:text-8xl">
          Some moments are <em className="font-normal text-pink">better shared.</em>
        </h1>
        <p className="mt-8 max-w-md text-base leading-relaxed text-muted-foreground">
          A shared cinema, wherever your friends happen to be.
        </p>
        <div className="mt-10 flex flex-wrap gap-4">
          <Link to="/create" className="rounded-sm bg-primary px-7 py-3.5 font-label text-xs tracking-[0.2em] text-primary-foreground transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring">
            CREATE A ROOM
          </Link>
          <Link to="/join" className="rounded-sm border border-foreground/40 px-7 py-3.5 font-label text-xs tracking-[0.2em] transition hover:border-foreground hover:bg-foreground/5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring">
            JOIN A ROOM
          </Link>
        </div>
      </div>
      <a href="#intro" className="absolute bottom-8 left-1/2 z-10 flex -translate-x-1/2 flex-col items-center gap-2 font-label text-[0.6rem] tracking-[0.3em] text-muted-foreground">
        SCROLL
        <span className="anim-cue block h-8 w-px bg-muted-foreground" />
      </a>
    </section>
  );
}
