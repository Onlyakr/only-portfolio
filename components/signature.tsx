import { useId } from "react";

import { signaturePaths, signatureViewBox } from "@/lib/signature";
import { cn } from "@/lib/utils";

// The pen strokes that cross each other. The core follows the middle of the ink in the A.
const A = "M670 1050L1634 280L1070 1170";
const A_CORE =
  "M704 1020L995 780L1228 600L1634 280L1519 450L1419 600L1342 720L1240 870L1157 1020L1070 1170";
const BAR = "M290 1035C560 890 900 740 1420 655";

// The outline is 8 KB, so the page holds it once and every signature points at it.
export const SignatureSprite = () => (
  <svg aria-hidden className="absolute size-0">
    <defs>
      <g id="signature" fillRule="evenodd">
        {signaturePaths.map((d) => (
          <path key={d.length} d={d} />
        ))}
      </g>
    </defs>
  </svg>
);

/** The signature behind a mask of pen strokes. globals.css draws the strokes in order, in the opening and under `signing`. */
export const SignedMark = ({ className }: { className?: string }) => {
  // Each mark needs a mask of its own: one inside a hidden header layout would hide the others.
  const pen = useId();

  return (
    <svg
      aria-hidden
      viewBox={signatureViewBox}
      className={cn("block overflow-visible fill-current", className)}
    >
      <mask
        id={pen}
        maskUnits="userSpaceOnUse"
        x="200"
        y="200"
        width="2600"
        height="1060"
      >
        <g className="pen" fill="none" stroke="#fff" strokeWidth="74">
          {/* The A crosses the bar, so its stroke would show pieces of the bar too early. The black covers them. */}
          <path pathLength="1" d={A} />
          <path
            className="cover"
            stroke="#000"
            strokeWidth="66"
            d={`${BAR}L1490 645`}
          />
          <path pathLength="1" strokeWidth="26" d={A_CORE} />
          <path pathLength="1" d={BAR} />
          <path
            pathLength="1"
            d="M1390 685L1590 630L1420 775L1760 605L1665 722C2050 630 2400 535 2700 553"
          />
          <path pathLength="1" d="M1370 918C1650 835 1950 740 2230 700" />
          <path pathLength="1" strokeWidth="110" d="M2340 695L2450 695" />
        </g>
      </mask>
      <use href="#signature" mask={`url(#${pen})`} />
    </svg>
  );
};
