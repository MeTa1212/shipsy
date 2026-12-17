import { useEffect, useRef } from 'react';

/**
 * Generic polling hook that invokes `callback` immediately (optional) and every `intervalMs`.
 * Automatically cleans up the timer on unmount or dependency changes.
 *
 * @param {Function} callback - Async or sync function to invoke on each tick
 * @param {number} [intervalMs=3000] - Polling interval in milliseconds
 * @param {object} [options]
 * @param {boolean} [options.enabled=true] - Toggle polling on/off
 * @param {boolean} [options.immediate=true] - Invoke once immediately on mount
 */
export function usePolling(
  callback,
  intervalMs = 3000,
  { enabled = true, immediate = true } = {}
) {
  const savedCallback = useRef(callback);

  useEffect(() => {
    savedCallback.current = callback;
  }, [callback]);

  useEffect(() => {
    if (!enabled) return undefined;

    if (immediate) {
      savedCallback.current?.();
    }

    const id = setInterval(() => {
      savedCallback.current?.();
    }, intervalMs);

    return () => clearInterval(id);
  }, [intervalMs, enabled, immediate]);
}

export default usePolling;
