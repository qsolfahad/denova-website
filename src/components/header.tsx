"use client";
import clsx from "clsx";
import { Menu, Search, ShoppingBag, UserRound } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { navLinks } from "@/data/site";
import { Logo } from "./brand";
import { useBag, useShop } from "./providers";

/** Pages that open on a dark, full-width image. The bar is transparent there until you scroll. */
const overImage = (path: string) => path === "/" || path === "/story";

export function Header() {
  const path = usePathname();
  const { panel, setPanel } = useShop();
  const { count } = useBag();
  const [scrolled, setScrolled] = useState(false);
  const [section, setSection] = useState<string | null>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // On the homepage, mark the menu item whose section is on screen.
  useEffect(() => {
    if (path !== "/") return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          const name = (e.target as HTMLElement).dataset.nav!;
          setSection((now) => (e.isIntersecting ? name : now === name ? null : now));
        }
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    document.querySelectorAll("[data-nav]").forEach((el) => observer.observe(el));
    return () => {
      observer.disconnect();
      setSection(null);
    };
  }, [path]);

  const isActive = (href: string) => {
    if (path === "/") return section ? href === section : href === "/";
    return href !== "/" && (path.startsWith(href) || (href === "/collection" && path.startsWith("/perfume")));
  };
  const clear = overImage(path) && !scrolled;
  const iconButton = "grid size-11 place-items-center transition-opacity hover:opacity-65";

  return (
    <header
      className={clsx(
        "fixed inset-x-0 top-0 z-40 transition-[background-color,color,box-shadow] duration-500",
        clear ? "bg-transparent text-ivory" : "bg-ivory text-ink shadow-[0_1px_0_rgb(27_23_20/0.12)]",
      )}
    >
      <div className={clsx("wrap grid grid-cols-[1fr_auto_1fr] items-center transition-[height] duration-500", scrolled ? "h-16" : "h-20")}>
        <nav aria-label="Main" className="hidden xl:block">
          <ul className="flex gap-7 text-[0.95rem]">
            {navLinks.map((l) => (
              <li key={l.href}>
                <Link
                  href={l.href}
                  aria-current={isActive(l.href) ? "page" : undefined}
                  className="relative block whitespace-nowrap py-2 after:absolute after:inset-x-0 after:bottom-1 after:h-px after:origin-left after:scale-x-0 after:bg-current after:transition-transform after:duration-500 after:ease-label hover:after:scale-x-100 aria-[current=page]:after:scale-x-100"
                >
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <button className={clsx(iconButton, "-ml-3 xl:hidden")} aria-label="Open menu" aria-expanded={panel === "menu"} onClick={() => setPanel("menu")}>
          <Menu strokeWidth={1.4} />
        </button>
        <Link href="/" aria-label="DENOVA, home">
          <Logo className="h-6 w-auto md:h-7" />
        </Link>
        <div className="-mr-3 flex justify-end">
          <button className={clsx(iconButton, "max-sm:hidden")} aria-label="Search perfumes" onClick={() => setPanel("search")}>
            <Search strokeWidth={1.4} />
          </button>
          <Link href="/account" className={clsx(iconButton, "max-sm:hidden")} aria-label="Your account">
            <UserRound strokeWidth={1.4} />
          </Link>
          <button className={clsx(iconButton, "relative")} aria-label={`Open bag, ${count} ${count === 1 ? "item" : "items"}`} onClick={() => setPanel("bag")}>
            <ShoppingBag strokeWidth={1.4} />
            {count > 0 && (
              <span className={clsx("absolute right-0.5 top-0.5 grid h-5 min-w-5 place-items-center rounded-full px-1 text-xs font-medium", clear ? "bg-champagne text-black" : "bg-wine text-ivory")}>
                {count}
              </span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
