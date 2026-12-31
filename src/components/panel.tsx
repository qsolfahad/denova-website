"use client";
import clsx from "clsx";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { useEffect, useRef } from "react";

/** Slide-in dialog: traps focus, closes on Escape or backdrop, returns focus, locks page scroll. */
export function Panel({
  open,
  onClose,
  label,
  side,
  className,
  children,
}: {
  open: boolean;
  onClose: () => void;
  label: string;
  side: "left" | "right" | "top";
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <AnimatePresence>
      {open && (
        <PanelBody key={label} onClose={onClose} label={label} side={side} className={className}>
          {children}
        </PanelBody>
      )}
    </AnimatePresence>
  );
}

function PanelBody({ onClose, label, side, className, children }: Omit<Parameters<typeof Panel>[0], "open">) {
  const ref = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    const box = ref.current!;
    (box.querySelector<HTMLElement>("[data-autofocus]") ?? box).focus({ preventScroll: true });
    const { overflow, paddingRight } = document.body.style;
    const bar = window.innerWidth - document.documentElement.clientWidth;
    document.body.style.overflow = "hidden";
    if (bar) document.body.style.paddingRight = `${bar}px`;

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") return close.current();
      if (e.key !== "Tab") return;
      const items = [...box.querySelectorAll<HTMLElement>("a[href],button:not(:disabled),input,select,textarea")].filter((n) => n.offsetParent);
      if (!items.length) return;
      const [first, last] = [items[0], items[items.length - 1]];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === box)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      Object.assign(document.body.style, { overflow, paddingRight });
      before?.focus({ preventScroll: true });
    };
  }, []);

  const away = side === "top" ? { y: "-100%" } : { x: side === "left" ? "-100%" : "100%" };
  return (
    <div className="fixed inset-0 z-50">
      <motion.div className="absolute inset-0 bg-black/60" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
      <motion.div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        initial={away}
        animate={{ x: 0, y: 0 }}
        exit={away}
        transition={{ duration: 0.55, ease: [0.22, 0.8, 0.24, 1] }}
        className={clsx(
          "absolute flex flex-col overflow-y-auto overscroll-contain outline-none",
          side === "top" ? "inset-x-0 top-0 max-h-full" : "inset-y-0 w-full max-w-md",
          side === "left" && "left-0",
          side === "right" && "right-0",
          className,
        )}
      >
        <button onClick={onClose} aria-label={`Close ${label.toLowerCase()}`} className="absolute right-4 top-4 z-10 grid size-11 place-items-center hover:opacity-65">
          <X strokeWidth={1.4} />
        </button>
        {children}
      </motion.div>
    </div>
  );
}
