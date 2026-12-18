"use client";

import { useEffect, useState } from "react";

const CopyEmail = ({ email }: { email: string }) => {
  const [isCopied, setIsCopied] = useState(false);

  useEffect(() => {
    if (!isCopied) return;
    const timer = setTimeout(() => setIsCopied(false), 1200);
    return () => clearTimeout(timer);
  }, [isCopied]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(email);
      setIsCopied(true);
    } catch {
      // The browser refused the clipboard, so open a message instead.
      location.href = `mailto:${email}`;
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={copy}
        className="block cursor-pointer text-left font-serif text-[clamp(1.75rem,7.9vw,5.75rem)] leading-[1.15] tracking-[-0.01em] whitespace-nowrap transition-transform duration-100 active:scale-[0.985] side:text-[clamp(2.5rem,min(6.5vw,14svh),7.625rem)]"
      >
        {isCopied ? (
          "Copied"
        ) : (
          <>
            {email}
            <span className="sr-only">, copy</span>
          </>
        )}
      </button>
      <span role="status" className="sr-only">
        {isCopied && "Email address copied"}
      </span>
    </>
  );
};
export default CopyEmail;
