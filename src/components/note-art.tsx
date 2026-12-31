import type { NoteKey } from "@/data/notes";

/** Engraving-style botanical drawings, drawn in code so they stay sharp and take any colour. */
const polar = (r: number, deg: number, cx = 50, cy = 50) => {
  const a = (deg * Math.PI) / 180;
  return [+(cx + r * Math.cos(a)).toFixed(2), +(cy + r * Math.sin(a)).toFixed(2)] as const;
};
const ring = (n: number, offset = 0) => Array.from({ length: n }, (_, i) => offset + (360 / n) * i);

/** A pointed petal from the centre outwards, with a midrib. */
function petal(angle: number, length: number, width: number, inner = 6, cx = 50, cy = 50, rib = true) {
  const [x0, y0] = polar(inner, angle, cx, cy);
  const [x1, y1] = polar(length, angle, cx, cy);
  const [a, b] = polar(length * 0.62, angle - width, cx, cy);
  const [c, d] = polar(length * 0.62, angle + width, cx, cy);
  const [m, n] = polar(length * 0.72, angle, cx, cy);
  return `M${x0} ${y0}Q${a} ${b} ${x1} ${y1}Q${c} ${d} ${x0} ${y0}Z${rib ? `M${x0} ${y0}L${m} ${n}` : ""}`;
}
const leaf = (x: number, y: number, x2: number, y2: number, bow: number) => {
  const [mx, my, dx, dy] = [(x + x2) / 2, (y + y2) / 2, x2 - x, y2 - y];
  const l = Math.hypot(dx, dy);
  const [nx, ny] = [(-dy / l) * bow, (dx / l) * bow];
  const veins = [0.3, 0.5, 0.7]
    .map((t) => {
      const [px, py] = [x + dx * t, y + dy * t];
      const k = 0.55 * (1 - Math.abs(t - 0.45));
      return `M${px} ${py}L${px + dx * 0.12 + nx * k} ${py + dy * 0.12 + ny * k}M${px} ${py}L${px + dx * 0.12 - nx * k} ${py + dy * 0.12 - ny * k}`;
    })
    .join("");
  return `M${x} ${y}Q${mx + nx} ${my + ny} ${x2} ${y2}Q${mx - nx} ${my - ny} ${x} ${y}ZM${x} ${y}L${x2} ${y2}${veins}`;
};

const segments = (r: number, n: number, cx = 50, cy = 50) =>
  ring(n)
    .map((a) => {
      const [x0, y0] = polar(r * 0.12, a + 180 / n, cx, cy);
      const [x1, y1] = polar(r * 0.92, a + 5, cx, cy);
      const [x2, y2] = polar(r * 0.92, a + 360 / n - 5, cx, cy);
      return `M${x0} ${y0}L${x1} ${y1}Q${polar(r * 1.04, a + 180 / n, cx, cy).join(" ")} ${x2} ${y2}Z`;
    })
    .join("");

const art: Record<NoteKey, React.ReactNode> = {
  citrus: (
    <>
      <circle cx="46" cy="54" r="33" /><circle cx="46" cy="54" r="28.5" />
      <path d={segments(28, 9, 46, 54)} />
      <path d={leaf(64, 26, 92, 10, 9)} /><path d="M58 24Q62 25 64 26" />
    </>
  ),
  bergamot: (
    <>
      <path d="M50 22C70 21 82 37 80 56C78 76 65 88 54 90Q50 95 46 90C35 88 22 76 20 56C18 37 30 21 50 22Z" />
      <path d="M50 22C43 40 43 70 49 90M50 22C57 40 57 70 51 90M50 22C30 38 30 70 45 88M50 22C70 38 70 70 55 88" opacity=".55" />
      <path d="M50 22Q49 15 45 10" /><path d={leaf(48, 16, 80, 8, 9)} /><path d={leaf(47, 14, 20, 12, 8)} />
      {[[30, 48], [34, 62], [68, 46], [70, 62], [38, 74], [62, 76], [50, 40], [50, 58]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r=".8" fill="currentColor" />)}
    </>
  ),
  rose: (
    <>
      <path d="M50 40C53 36 59 38 58 43C57 49 47 50 44 44C41 36 49 29 57 31C67 33 68 46 61 52C52 59 38 55 36 44C34 31 46 21 59 24C73 27 78 43 71 54C62 67 40 67 31 54" />
      <path d="M36 44C26 40 24 52 31 58C37 69 53 73 64 65M71 54C81 50 80 38 74 34M64 65C76 66 82 58 79 48M31 58C24 60 27 70 38 71C48 78 62 76 68 68M46 24C38 17 27 26 29 36" />
      <path d="M50 75Q51 88 47 97" /><path d={leaf(50, 86, 78, 82, 9)} /><path d={leaf(49, 90, 22, 84, 9)} />
    </>
  ),
  jasmine: (
    <>
      {ring(5, -90).map((a) => <path key={a} d={petal(a, 31, 26, 4, 44, 42)} />)}
      <circle cx="44" cy="42" r="3.4" /><circle cx="44" cy="42" r="1" fill="currentColor" />
      {ring(5, -60).map((a) => <path key={a} d={petal(a, 15, 27, 2, 77, 72, false)} />)}
      <circle cx="77" cy="72" r="1.6" />
      <path d="M53 66Q58 84 54 96M57 84Q66 84 71 80" /><path d={leaf(56, 90, 28, 88, 8)} />
    </>
  ),
  vanilla: (
    <>
      {[-150, -90, -30, 35, 145].map((a) => <path key={a} d={petal(a, 32, 16, 5, 50, 36)} />)}
      <path d="M43 38C40 50 44 58 50 60C56 58 60 50 57 38C54 42 46 42 43 38ZM46 44Q50 58 54 44" />
      <path d="M30 60C28 74 34 88 42 97M34 59C32 73 38 86 46 95M42 97Q46 98 46 95M30 60Q31 57 34 59" />
      <path d="M66 58C71 72 68 86 62 97M70 57C75 72 72 87 66 98M62 97Q63 100 66 98M66 58Q67 55 70 57" />
    </>
  ),
  oud: (
    <>
      <path d="M24 84L16 60L26 38L22 24L40 12L54 18L70 12L82 32L76 50L86 68L74 88L50 92Z" />
      <path d="M40 12C44 30 34 40 40 58C44 72 36 80 38 90M54 18C50 34 60 44 54 60C50 74 58 82 54 92M70 12C64 30 74 42 68 58C64 70 72 78 70 88M26 38C34 46 26 58 32 70C34 78 28 80 30 86" />
      <path d="M44 34C50 40 46 52 48 60C44 54 42 44 44 34ZM60 46C66 54 60 64 62 74C57 66 56 56 60 46ZM34 48C38 54 34 60 36 66C32 60 32 54 34 48Z" fill="currentColor" fillOpacity=".55" />
    </>
  ),
  musk: (
    <>
      {[7, 13, 19, 25, 31, 37, 43].map((r, i) => (
        <path key={r} opacity={1 - i * 0.11} d={ring(48).map((a, k) => {
          const w = r + Math.sin((a * 3 * Math.PI) / 180 + i * 0.7) * (0.6 + i * 0.75);
          return `${k ? "L" : "M"}${polar(w, a).join(" ")}`;
        }).join("") + "Z"} />
      ))}
    </>
  ),
  amber: (
    <>
      <path d="M50 8C62 24 80 40 80 60C80 80 66 92 50 92C34 92 20 80 20 60C20 40 38 24 50 8Z" />
      <path d="M50 20C59 33 71 45 71 60C71 75 62 84 50 84" opacity=".5" /><path d="M30 60C30 50 35 42 40 36" />
      <path d="M42 60C46 54 56 54 60 60C56 67 46 67 42 60ZM51 55V66M44 56L38 50M44 64L38 70M58 56L64 50M58 64L64 70M60 60L66 60" />
      <circle cx="36" cy="74" r="2" /><circle cx="62" cy="76" r="1.4" /><circle cx="58" cy="38" r="1.6" />
    </>
  ),
  wood: (
    <>
      <path d="M36 20L82 14C90 24 91 44 86 58L44 76" /><ellipse cx="38" cy="48" rx="22" ry="28.5" transform="rotate(-8 38 48)" />
      {[0.8, 0.6, 0.42, 0.24, 0.1].map((k) => <ellipse key={k} cx={38 + (1 - k) * 1.6} cy={48 - (1 - k)} rx={22 * k} ry={28.5 * k} transform="rotate(-8 38 48)" />)}
      <path d="M54 28L84 24M60 38L80 35M61 50L88 45M58 60L78 55M66 30L74 29" opacity=".6" />
      <path d={leaf(60, 78, 88, 90, 7)} /><path d={leaf(58, 80, 34, 94, 7)} />
    </>
  ),
  spice: (
    <>
      {ring(8, 22.5).map((a) => <path key={a} d={petal(a, 40, 13, 7, 50, 50, false)} />)}
      {ring(8, 22.5).map((a) => { const [x, y] = polar(25, a); return <ellipse key={a} cx={x} cy={y} rx="5" ry="2.6" transform={`rotate(${a} ${x} ${y})`} fill="currentColor" fillOpacity=".45" />; })}
      <circle cx="50" cy="50" r="4" />
    </>
  ),
  leaf: (
    <>
      <path d="M50 96Q48 60 52 12" />
      {[[50, 84, 24, 70], [50, 80, 76, 64], [49, 64, 22, 46], [50, 58, 77, 40], [50, 42, 30, 22], [51, 36, 70, 18]].map((p) => <path key={p.join()} d={leaf(p[0], p[1], p[2], p[3], 8)} />)}
    </>
  ),
  drop: (
    <>
      <path d="M50 12C62 32 76 46 76 62C76 78 64 88 50 88C36 88 24 78 24 62C24 46 38 32 50 12Z" />
      <path d="M34 62C34 72 41 79 50 80" />
    </>
  ),
};

export function NoteArt({ note, className }: { note: NoteKey; className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} fill="none" stroke="currentColor" strokeWidth="1.15" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {art[note]}
    </svg>
  );
}
