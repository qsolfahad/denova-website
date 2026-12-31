import { Logo } from "@/components/brand";

export default function Loading() {
  return (
    <div className="grid min-h-[80svh] place-items-center" role="status">
      <Logo className="w-44 animate-pulse text-ink/60" />
      <span className="sr-only">Loading</span>
    </div>
  );
}
