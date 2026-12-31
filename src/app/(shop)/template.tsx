/** Re-mounts on every page change, which replays the page-in transition. */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="page-in">{children}</div>;
}
