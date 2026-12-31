"use client";
import { AnimatePresence, motion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { formatPkr } from "@/lib/format";
import type { Product } from "@/lib/schemas";
import { AddToBag } from "./add-to-bag";
import { useShop } from "./providers";

type Mood = Product["moods"][number];
const questions: { ask: string; options: { label: string; detail: string; moods: Mood[] }[] }[] = [
  {
    ask: "Which light do you look best in?",
    options: [
      { label: "Candlelight", detail: "Low, red and close", moods: ["magnetic", "romantic"] },
      { label: "Golden hour", detail: "Everything turning amber", moods: ["warm", "luminous"] },
      { label: "Early morning", detail: "Pale and just beginning", moods: ["tender", "luminous"] },
      { label: "Before the rain", detail: "Blue, grey and still", moods: ["cool", "calm"] },
    ],
  },
  {
    ask: "What would you like people to say after you leave?",
    options: [
      { label: "“Who was that?”", detail: "Curiosity", moods: ["magnetic", "bold"] },
      { label: "“I could have talked all night.”", detail: "Warmth", moods: ["warm", "romantic"] },
      { label: "“That was lovely.”", detail: "Ease", moods: ["tender", "luminous"] },
      { label: "Nothing. They are still thinking.", detail: "Quiet confidence", moods: ["calm", "bold"] },
    ],
  },
  {
    ask: "Pick something to run your hand over.",
    options: [
      { label: "Velvet", detail: "Heavy and dark", moods: ["bold", "magnetic"] },
      { label: "Warm linen", detail: "Straight from the sun", moods: ["warm", "romantic"] },
      { label: "Petals", detail: "Cool, then soft", moods: ["tender", "luminous"] },
      { label: "Smooth stone", detail: "Washed by a river", moods: ["cool", "calm"] },
    ],
  },
];

export function ScentFinder() {
  const { products } = useShop();
  const [answers, setAnswers] = useState<number[]>([]);
  const heading = useRef<HTMLHeadingElement>(null);
  const step = answers.length;
  const moved = useRef(false);
  useEffect(() => {
    if (moved.current) heading.current?.focus({ preventScroll: true });
  }, [step]);

  const wanted = answers.flatMap((a, i) => questions[i].options[a].moods);
  const ranked = products
    .map((product) => ({ product, score: wanted.filter((m) => product.moods.includes(m)).length }))
    .sort((a, b) => b.score - a.score || a.product.sort - b.product.sort);
  const best = ranked[0]?.product;
  const second = ranked[1]?.product;
  const shared = best ? [...new Set(wanted.filter((m) => best.moods.includes(m)))] : [];
  const go = (next: number[]) => {
    moved.current = true;
    setAnswers(next);
  };
  const done = step === questions.length;

  return (
    <div className="min-h-svh text-ivory transition-colors duration-1000" style={{ background: done && best ? best.theme.deep : "#000" }}>
      <div className="wrap flex min-h-svh flex-col justify-center pb-20 pt-32">
        <AnimatePresence mode="wait" initial={false}>
          {!done ? (
            <motion.section key={step} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }} aria-labelledby="question">
              <p>Question {step + 1} of {questions.length}</p>
              <h1 id="question" ref={heading} tabIndex={-1} className="display-lg mt-4 max-w-[20ch] outline-none">{questions[step].ask}</h1>
              <ul className="mt-12 grid gap-px bg-ivory/30 py-px md:grid-cols-2">
                {questions[step].options.map((o, i) => (
                  <li key={o.label} className="bg-black">
                    <button onClick={() => go([...answers, i])} className="group flex min-h-28 w-full flex-col justify-center px-2 py-6 text-left transition-colors duration-500 hover:bg-champagne hover:text-black md:min-h-36 md:px-8">
                      <span className="font-display text-2xl font-bold md:text-3xl">{o.label}</span>
                      <span className="mt-1 opacity-85">{o.detail}</span>
                    </button>
                  </li>
                ))}
              </ul>
              {step > 0 ? <button className="link mt-7 min-h-11" onClick={() => go(answers.slice(0, -1))}>Go back one question</button> : <p className="mt-7 max-w-xl text-ivory/85">There are no wrong answers. We match on mood, using the character we gave each perfume.</p>}
            </motion.section>
          ) : best ? (
            <motion.section key="result" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.6 }} className="grid items-center gap-10 lg:grid-cols-2 lg:gap-20" aria-labelledby="result">
              <div className="label-shape relative mx-auto aspect-[4/5] w-full max-w-md bg-black lg:order-2">
                {best.images[0] && <Image src={best.images[0].url} alt={best.images[0].alt} fill sizes="28rem" className="object-cover" />}
              </div>
              <div>
                <p className="text-lg">You sound like</p>
                <h1 id="result" ref={heading} tabIndex={-1} className="display-xl mt-2 uppercase outline-none">{best.name}</h1>
                <p className="mt-6 max-w-lg text-lg">{best.description}</p>
                {shared.length > 0 && <p className="mt-5">You both came out as {shared.length > 1 ? `${shared.slice(0, -1).join(", ")} and ${shared.at(-1)}` : shared[0]}.</p>}
                <p className="mt-6 text-2xl">{formatPkr(best.price)}</p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <AddToBag product={best} />
                  <Link href={`/perfume/${best.slug}`} className="btn btn-line-ivory">Get to know it</Link>
                </div>
                <div className="mt-9 flex flex-wrap gap-x-7 gap-y-1 border-t border-ivory/30 pt-4">
                  {second && <Link href={`/perfume/${second.slug}`} className="link inline-flex min-h-11 items-center">A close second: {second.name}</Link>}
                  <button className="link min-h-11" onClick={() => go([])}>Start again</button>
                </div>
              </div>
            </motion.section>
          ) : (
            <p key="none">There are no perfumes on sale right now.</p>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
