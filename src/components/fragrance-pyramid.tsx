"use client";
import clsx from "clsx";
import { AnimatePresence, motion } from "framer-motion";
import { useId, useState } from "react";
import { illustrationFor, layers, noteGuide, type Layer, type NoteKey } from "@/data/notes";
import type { Product } from "@/lib/schemas";
import { LABEL_PATH } from "./brand";
import { NoteArt } from "./note-art";

/** Where each layer sits on the label, in percent from the top. */
const bands: Record<Layer, { top: number; height: number; line: string | null }> = {
  top: { top: 0, height: 37, line: "M0 37C4 34 9 34 12 37C16 34.5 20 35 23 38C40 32 60 32 77 38C80 35 84 34.5 88 37C91 34 96 34 100 37" },
  heart: { top: 37, height: 32, line: "M0 69C4 66 9 66 12 69C16 66.5 20 67 23 70C40 64 60 64 77 70C80 67 84 66.5 88 69C91 66 96 66 100 69" },
  base: { top: 69, height: 31, line: null },
};

/**
 * The fragrance pyramid, drawn as a DENOVA label with three bands.
 * Without `notes` it is a general guide. With `notes` it shows one perfume, using only
 * what DENOVA has entered for it.
 */
export function FragrancePyramid({ notes, theme, name }: { notes?: Product["notes"]; theme?: Product["theme"]; name?: string }) {
  const [layer, setLayer] = useState<Layer>("top");
  const [picked, setPicked] = useState<string | null>(null);
  const id = useId();
  const items = (key: Layer): { key: NoteKey; name: string; smell?: string }[] =>
    notes
      ? notes[key].map((n) => ({ key: illustrationFor(n), name: n, smell: noteGuide.find((g) => g.name.toLowerCase() === n.toLowerCase())?.smell }))
      : noteGuide.filter((n) => n.layer === key);
  const current = layers.find((l) => l.key === layer)!;
  const shown = items(layer);
  const chosen = shown.find((n) => n.name === picked) ?? shown[0];
  const glow = theme?.glow ?? "#8a672c";
  const choose = (key: Layer) => {
    setLayer(key);
    setPicked(null);
  };

  return (
    <div className="grid items-center gap-12 lg:grid-cols-[minmax(0,25rem)_1fr] lg:gap-24">
      <div className="relative mx-auto aspect-[100/112] w-full max-w-[25rem]" role="tablist" aria-label="Fragrance layers" aria-orientation="vertical"
        onKeyDown={(e) => {
          const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
          if (!step) return;
          e.preventDefault();
          const next = layers[(layers.findIndex((l) => l.key === layer) + step + 3) % 3].key;
          choose(next);
          document.getElementById(`${id}-${next}`)?.focus();
        }}
      >
        <svg viewBox="0 0 100 112" className="absolute inset-0 size-full" aria-hidden="true">
          <defs><clipPath id={`${id}-clip`}><path d={LABEL_PATH} transform="scale(100 112)" /></clipPath></defs>
          <g clipPath={`url(#${id}-clip)`}>
            <rect width="100" height="112" fill={theme?.deep ?? "#17110a"} />
            {layers.map(({ key }) => (
              <rect key={key} x="0" width="100" y={(bands[key].top * 112) / 100 - 3} height={(bands[key].height * 112) / 100 + 5} fill={glow} style={{ transition: "opacity .6s" }} opacity={layer === key ? 0.72 : key === "top" ? 0.1 : key === "heart" ? 0.18 : 0.26} />
            ))}
            {layers.map(({ key }) => bands[key].line && <path key={key} d={bands[key].line!} transform="scale(1 1.12)" fill="none" stroke="#f2efe8" strokeWidth=".45" />)}
          </g>
          <path d={LABEL_PATH} transform="scale(100 112)" fill="none" stroke="#f2efe8" strokeWidth=".6" vectorEffect="non-scaling-stroke" />
        </svg>
        {layers.map(({ key, name: title }) => (
          <button
            key={key}
            id={`${id}-${key}`}
            role="tab"
            aria-selected={layer === key}
            aria-controls={`${id}-panel`}
            tabIndex={layer === key ? 0 : -1}
            onClick={() => choose(key)}
            className={clsx("absolute inset-x-0 flex flex-col items-center justify-center gap-2 text-ivory outline-offset-[-10px]", key === "top" && "pt-[6%]")}
            style={{ top: `${bands[key].top}%`, height: `${bands[key].height}%` }}
          >
            <span className="font-display text-2xl font-bold">{title}</span>
            <span className={clsx("flex gap-4 transition-opacity duration-500", layer === key ? "opacity-100" : "opacity-60")}>
              {items(key).slice(0, 4).map((n) => <NoteArt key={n.name} note={n.key} className="size-10 sm:size-12" />)}
            </span>
          </button>
        ))}
      </div>

      <div id={`${id}-panel`} role="tabpanel" aria-labelledby={`${id}-${layer}`} className="min-h-[24rem]">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={layer} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
            <p className="font-display text-2xl font-bold md:text-3xl">{current.when}</p>
            <p className="mt-3 max-w-lg text-lg">{current.text}</p>
            {shown.length ? (
              <>
                <ul className="mt-9 flex flex-wrap gap-3">
                  {shown.map((n) => (
                    <li key={n.name}>
                      <button
                        aria-pressed={chosen?.name === n.name}
                        onClick={() => setPicked(n.name)}
                        className="flex w-[6.75rem] flex-col items-center gap-2 border border-current/30 px-2 py-4 transition-colors hover:border-current aria-pressed:border-current aria-pressed:bg-current/10"
                      >
                        <NoteArt note={n.key} className="size-14" />
                        <span className="leading-tight">{n.name}</span>
                      </button>
                    </li>
                  ))}
                </ul>
                <p className="mt-6 min-h-14 max-w-lg text-lg" aria-live="polite">{chosen?.smell}</p>
              </>
            ) : (
              <p className="mt-8 max-w-lg border-l border-current/50 pl-5">
                DENOVA has not published the {current.name.toLowerCase()} for {name} yet. We would rather leave this empty than guess.
              </p>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
