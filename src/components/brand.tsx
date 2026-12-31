import { LOGO_PATH, LOGO_VIEWBOX } from "./logo-path";

export function Logo({ className, title = "DENOVA" }: { className?: string; title?: string }) {
  return (
    <svg viewBox={LOGO_VIEWBOX} className={className} fill="currentColor" role="img" aria-label={title}>
      <path fillRule="evenodd" d={LOGO_PATH} />
    </svg>
  );
}

/** The label outline from the bottle, in 0–1 units so it fits any box. */
export const LABEL_PATH =
  "M0 1V.17C0 .13 .035 .105 .095 .105C.125 .105 .142 .1 .16 .088C.25 .032 .37 0 .5 0C.63 0 .75 .032 .84 .088C.858 .1 .875 .105 .905 .105C.965 .105 1 .13 1 .17V1Z";

export function LabelShapeDefs() {
  return (
    <svg width="0" height="0" className="absolute" aria-hidden="true">
      <defs>
        <clipPath id="label-shape" clipPathUnits="objectBoundingBox">
          <path d={LABEL_PATH} />
        </clipPath>
      </defs>
    </svg>
  );
}

/** The scalloped line from the foot of the label, used where one section meets the next. */
export function Scallop({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 1440 56" preserveAspectRatio="none" aria-hidden="true" className={`block h-8 w-full md:h-14 ${className}`} fill="currentColor">
      <path d="M0 57V32C18 18 46 18 62 33C82 22 112 24 128 38C400 0 1040 0 1312 38C1328 24 1358 22 1378 33C1394 18 1422 18 1440 32V57Z" />
    </svg>
  );
}
