/**
 * "5m ago" from an ISO timestamp.
 *
 * Its own module rather than a helper inside the popover so it can be tested without a bundler —
 * `node --test` strips types from .ts but will not parse the JSX in a .tsx component.
 *
 * `now` is injectable for exactly that reason: a function that reads the clock itself can only be
 * tested by sleeping or by mocking global Date, and both are worse than one optional argument.
 */
export function relativeTime(iso: string, now: number = Date.now()): string {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return '';

  // Clamped at zero: a server clock a second ahead of the browser must read "Just now", never
  // "-1m ago". Skew between two machines is normal and is not worth surfacing to a user.
  const seconds = Math.max(0, Math.floor((now - then) / 1000));
  if (seconds < 60) return 'Just now';

  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;

  const days = Math.floor(hours / 24);
  // Past a week the elapsed time stops being the useful fact and the date starts being it.
  return days < 7 ? `${days}d ago` : new Date(iso).toLocaleDateString();
}
