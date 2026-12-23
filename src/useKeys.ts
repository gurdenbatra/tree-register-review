import { useEffect } from 'react';

/**
 * Single-key shortcuts for the whole page. They never fire while someone is typing in a field
 * or holding a modifier, and `on` lets a person switch them off (WCAG 2.1.4).
 */
export function useKeys(keys: Record<string, () => void>, on: boolean) {
  useEffect(() => {
    if (!on) return;
    const down = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if ((event.target as Element).closest?.('input, textarea, select')) return;
      const run = keys[event.key.toLowerCase()];
      if (!run) return;
      event.preventDefault();
      run();
    };
    window.addEventListener('keydown', down);
    return () => window.removeEventListener('keydown', down);
  }); // no dependency list: the handlers change with every render, and re-listening is cheap
}
