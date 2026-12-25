import { useEffect, useEffectEvent } from 'react';

const VISIBLE_MS = 5000;

/** A short message that goes away by itself. */
export function Toast({ message, onDone }) {
  const finish = useEffectEvent(onDone);

  useEffect(() => {
    if (!message) return undefined;
    const timer = setTimeout(() => finish(), VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [message]);

  return <div role="status">{message && <p className="toast">{message}</p>}</div>;
}
