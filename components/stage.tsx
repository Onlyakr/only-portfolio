"use client";

import { useEffect } from "react";

// Placeholder for the WebGL point cloud. It only flips the page to "ready".
const Stage = () => {
  useEffect(() => {
    document.documentElement.dataset.phase = "ready";
  }, []);

  return <div aria-hidden className="fixed inset-0 -z-10" />;
};
export default Stage;
