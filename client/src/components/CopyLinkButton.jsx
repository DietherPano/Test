import { useEffect, useState } from 'react';

const DONE_MS = 2500;

/** Copies the full address of a page in the hall. */
export function CopyLinkButton({ path }) {
  const [isCopied, setIsCopied] = useState(false);

  useEffect(() => {
    if (!isCopied) return undefined;
    const timer = setTimeout(() => setIsCopied(false), DONE_MS);
    return () => clearTimeout(timer);
  }, [isCopied]);

  async function copy() {
    const address = new URL(path, location.href).href;
    try {
      await navigator.clipboard.writeText(address);
      setIsCopied(true);
    } catch {
      // Some browsers refuse. Show it instead, so it can be copied by hand.
      prompt('Copy this link:', address);
    }
  }

  return (
    <button type="button" onClick={copy}>
      {isCopied ? 'Link copied' : 'Copy link'}
    </button>
  );
}
