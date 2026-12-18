"use client";

import { useEffect, useRef } from "react";

import { pullBack } from "@/lib/signature-camera";
import { signatureViewBox } from "@/lib/signature";

const INPUTS = ["pointerdown", "keydown", "wheel", "touchstart"] as const;

const HeroSignature = () => {
  const ref = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const root = document.documentElement;
    const signature = ref.current;
    if (!signature || root.dataset.intro !== "play") return;

    const finish = () => {
      delete root.dataset.intro;
      INPUTS.forEach((type) => removeEventListener(type, stop));
    };
    // A reload can restore the scroll position further down the page.
    if (scrollY > 0) return finish();

    const stop = pullBack(signature, () => {
      sessionStorage.setItem("intro", "done");
      finish();
    });
    INPUTS.forEach((type) => addEventListener(type, stop, { passive: true }));
    return stop;
  }, []);

  return (
    <svg
      ref={ref}
      aria-hidden
      viewBox={signatureViewBox}
      className="hero-signature m-auto block aspect-2400/890 w-[min(100%,86svh)] fill-current side:mr-[2%] side:w-[min(62%,64svh)]"
    >
      <use href="#signature" />
    </svg>
  );
};
export default HeroSignature;
