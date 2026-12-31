"use client";
import { motion } from "framer-motion";
import { useId, useState } from "react";
import type { Product } from "@/lib/schemas";

type Performance = Product["performance"];
const W = 1000, H = 340, FLOOR = 300, TOP = 40;

/** Typical shape: a fast rise on application, then a long fade. Known projection and sillage tilt it slightly. */
function makeCurve({ projection, sillage }: Performance) {
  const peak = 0.72 + (projection ?? 3) * 0.056;
  const tail = 0.05 + (sillage ?? 3) * 0.035;
  return (t: number) => (1 - Math.exp(-t / 0.018)) * (tail + (peak - tail) * Math.exp(-Math.pow(t / 0.46, 1.35)));
}

const stages = [
  { to: 0.04, name: "Initial application", text: "The spray settles and the scent opens at full strength." },
  { to: 0.2, name: "Opening", text: "Top notes lead. Bright, clear, and noticed by whoever is next to you." },
  { to: 0.62, name: "Heart", text: "The main character. Steadier, warmer, and the longest part of the wear." },
  { to: 1, name: "Dry down", text: "Base notes stay close to the skin and hold on to fabric." },
];
const strength = (v: number) => (v > 0.72 ? "Strong" : v > 0.45 ? "Clear" : v > 0.24 ? "Soft" : "Close to the skin");

export function PerformanceCurve({ performance, colour = "#d8c29a" }: { performance?: Performance; colour?: string }) {
  const perf = performance ?? { longevityMinHours: null, longevityMaxHours: null, projection: null, sillage: null };
  const curve = makeCurve(perf);
  const hours = perf.longevityMaxHours;
  const [t, setT] = useState(0.12);
  const id = useId();
  const x = (v: number) => v * W;
  const y = (v: number) => FLOOR - v * (FLOOR - TOP);
  const points = Array.from({ length: 121 }, (_, i) => Math.pow(i / 120, 1.6));
  const line = points.map((p, i) => `${i ? "L" : "M"}${x(p).toFixed(1)} ${y(curve(p)).toFixed(1)}`).join("");
  const stage = stages.find((s) => t <= s.to)!;
  const elapsed = Math.round(t * (hours ?? 0) * 2) / 2;
  const minutes = Math.max(5, Math.round((t * (hours ?? 0) * 60) / 5) * 5);
  const time = hours ? (elapsed < 1 ? `about ${minutes} minutes in` : `about ${elapsed} ${elapsed === 1 ? "hour" : "hours"} in`) : null;
  const ticks = hours ? [0, 0.25, 0.5, 0.75, 1].map((p) => ({ p, label: p === 0 ? "On skin" : `${+(p * hours).toFixed(1)} h` })) : [{ p: 0, label: "On skin" }, { p: 1, label: "Fades" }];

  return (
    <figure>
      <div className="grid gap-1 sm:grid-cols-[16rem_1fr] sm:gap-8" aria-live="polite">
        <p className="font-display text-2xl font-bold">{stage.name}</p>
        <p>
          <span className="font-medium">{strength(curve(t))}{time && `, ${time}`}.</span> {stage.text}
        </p>
      </div>
      <div
        className="relative mt-8 touch-pan-y"
        onPointerMove={(e) => {
          if (e.pointerType === "touch") return;
          const box = e.currentTarget.getBoundingClientRect();
          setT(Math.min(1, Math.max(0, (e.clientX - box.left) / box.width)));
        }}
      >
        <svg viewBox={`0 0 ${W} ${H}`} className="block w-full overflow-visible" aria-hidden="true">
          <defs>
            <clipPath id={`${id}-stage`}>
              <rect x={x(stages[stages.indexOf(stage) - 1]?.to ?? 0)} width={x(stage.to - (stages[stages.indexOf(stage) - 1]?.to ?? 0))} y="0" height={FLOOR} />
            </clipPath>
            <clipPath id={`${id}-draw`}>
              <motion.rect x="0" y="-10" height={H + 20} initial={{ width: 0 }} whileInView={{ width: W }} viewport={{ once: true, amount: 0.4 }} transition={{ duration: 1.8, ease: "easeInOut" }} />
            </clipPath>
          </defs>
          {stages.slice(0, -1).map((s) => <line key={s.name} x1={x(s.to)} x2={x(s.to)} y1={TOP - 20} y2={FLOOR} stroke="currentColor" strokeOpacity=".2" />)}
          <path d={`${line}L${W} ${FLOOR}L0 ${FLOOR}Z`} fill={colour} fillOpacity=".08" />
          <path d={`${line}L${W} ${FLOOR}L0 ${FLOOR}Z`} fill={colour} fillOpacity=".26" clipPath={`url(#${id}-stage)`} />
          <path d={line} fill="none" stroke={colour} strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" clipPath={`url(#${id}-draw)`} />
          <line x1="0" x2={W} y1={FLOOR} y2={FLOOR} stroke="currentColor" strokeOpacity=".45" />
          <line x1={x(t)} x2={x(t)} y1={y(curve(t))} y2={FLOOR} stroke="currentColor" strokeOpacity=".6" />
        </svg>
        <span className="pointer-events-none absolute size-4 -translate-1/2 rounded-full border-2 border-current" style={{ left: `${t * 100}%`, top: `${(y(curve(t)) / H) * 100}%`, background: colour }} />
      </div>
      <input
        type="range" min={0} max={100} value={Math.round(t * 100)} onChange={(e) => setT(Number(e.target.value) / 100)}
        aria-label="Move through the wear" aria-valuetext={`${stage.name}, ${strength(curve(t)).toLowerCase()}${time ? `, ${time}` : ""}`}
        className="-mt-6 block h-11 w-full cursor-pointer md:-mt-8" style={{ accentColor: colour }}
      />
      <div className="relative h-7 text-[0.95rem]" aria-hidden="true">
        {ticks.map(({ p, label }) => <span key={p} className="absolute whitespace-nowrap" style={{ left: `${p * 100}%`, transform: `translateX(${p === 0 ? 0 : p === 1 ? -100 : -50}%)` }}>{label}</span>)}
      </div>
      <figcaption className="mt-5 max-w-2xl text-[0.95rem] opacity-75">
        {hours
          ? "An illustration based on DENOVA's own wear estimates, not a laboratory measurement. Skin, weather and how much you apply all change it."
          : "An illustration of how an extrait usually develops, not a measurement. It has no hours on it because DENOVA has not published any yet."}
      </figcaption>
    </figure>
  );
}
