import { Notice } from "../form";

export function Loading({ error, retry }: { error: string; retry: () => void }) {
  return error ? (
    <div className="max-w-xl space-y-4"><Notice tone="error">{error}</Notice><button className="btn btn-ink" onClick={retry}>Try again</button></div>
  ) : <p role="status">Loading…</p>;
}
