"use client";
import clsx from "clsx";
import { Pause, Play } from "lucide-react";
import Image, { getImageProps } from "next/image";
import { useEffect, useRef, useState } from "react";

type Source = { url: string; media?: string };

/**
 * Silent, looping background film. The poster shows first and stays if the video can't play.
 * The file loads only when near the screen, pauses off screen, and does not autoplay for
 * people who prefer reduced motion or are saving data. There is always a pause button.
 */
export function Film({ sources, poster, posterMobile, alt, priority = false, className, sizes = "100vw" }: {
  sources: Source[]; poster: string | null; posterMobile?: string; alt: string; priority?: boolean; className?: string; sizes?: string;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const [near, setNear] = useState(false);
  const [ready, setReady] = useState(false);
  const [playing, setPlaying] = useState(false);
  const stopped = useRef(false);

  useEffect(() => {
    const el = video.current;
    if (!el) return;
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    const auto = !window.matchMedia("(prefers-reduced-motion: reduce)").matches && !saveData;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          if (auto) setNear(true);
          if (auto && !stopped.current) el.play().catch(() => {});
        } else el.pause();
      },
      { rootMargin: "25% 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // <source> tags are added late, so the element has to be told to load them.
  useEffect(() => {
    const el = video.current;
    if (!near || !el) return;
    el.load();
    if (!stopped.current) el.play().catch(() => {});
  }, [near]);

  const toggle = () => {
    const el = video.current!;
    stopped.current = !el.paused;
    if (!el.paused) return el.pause();
    if (near) void el.play().catch(() => {});
    else setNear(true);
  };

  return (
    <div className={clsx("absolute inset-0 overflow-hidden bg-black", className)}>
      {poster && !posterMobile && <Image src={poster} alt={alt} fill sizes={sizes} preload={priority} className="object-cover" />}
      {poster && posterMobile && <ResponsivePoster wide={poster} tall={posterMobile} alt={alt} priority={priority} />}
      <video ref={video} muted loop playsInline preload="none" tabIndex={-1} aria-hidden="true"
        onPlaying={() => { setReady(true); setPlaying(true); }} onPause={() => setPlaying(false)}
        className={clsx("absolute inset-0 size-full object-cover transition-opacity duration-700", ready ? "opacity-100" : "opacity-0")}
      >
        {near && sources.map((s) => <source key={s.url} src={s.url} media={s.media} type={/\.webm(\?|$)/.test(s.url) ? "video/webm" : "video/mp4"} />)}
      </video>
      <button onClick={toggle} aria-label={playing ? "Pause film" : "Play film"} className="absolute bottom-5 right-5 z-20 grid size-11 place-items-center border border-ivory/60 bg-black/45 text-ivory transition-colors hover:bg-ivory hover:text-black md:bottom-8 md:right-8">
        {playing ? <Pause size={17} strokeWidth={1.5} /> : <Play size={17} strokeWidth={1.5} />}
      </button>
    </div>
  );
}

/** One picture, two crops: the browser downloads only the one that fits the screen. */
function ResponsivePoster({ wide, tall, alt, priority }: { wide: string; tall: string; alt: string; priority: boolean }) {
  const common = { alt, sizes: "100vw", fill: true, fetchPriority: priority ? ("high" as const) : undefined, loading: priority ? ("eager" as const) : undefined };
  const { props: { srcSet: wideSet } } = getImageProps({ ...common, src: wide });
  const { props: img } = getImageProps({ ...common, src: tall });
  return (
    <picture>
      <source media="(min-width: 768px)" srcSet={wideSet} sizes="100vw" />
      <img {...img} alt={alt} className="object-cover" />
    </picture>
  );
}
