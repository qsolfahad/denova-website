import Link from "next/link";
import { Logo } from "@/components/brand";

export default function NotFound() {
  return (
    <main className="grid min-h-svh place-items-center bg-black p-8 text-ivory">
      <div className="flex max-w-xl flex-col items-start gap-7">
        <Link href="/" aria-label="DENOVA, home"><Logo className="h-7 w-auto text-champagne" /></Link>
        <h1 className="display-lg">Nothing on this shelf</h1>
        <p>The page may have moved, or the perfume may no longer be sold.</p>
        <Link href="/collection" className="btn btn-champagne">See the collection</Link>
      </div>
    </main>
  );
}
