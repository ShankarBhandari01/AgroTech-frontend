import { RELEASE_STAGE, RELEASE_LABEL } from '@/lib/release';

/**
 * What this build calls itself, rendered from one place.
 *
 * `variant="stage"` is the compact marker beside the logo; `variant="full"` is the version and
 * stage together for page footers. Both read the same constants, so a release bump or leaving beta
 * changes every appearance at once — which is the whole point. Three components used to hard-code
 * "v2.4.0 PRO", and it was wrong on both counts by the time anyone looked.
 *
 * Renders nothing when there is no stage and no version to report, rather than an empty pill.
 */
export function ReleaseBadge({
  variant = 'stage',
  className = '',
}: {
  variant?: 'stage' | 'full';
  className?: string;
}) {
  const text = variant === 'stage' ? RELEASE_STAGE : RELEASE_LABEL;
  if (!text) return null;

  if (variant === 'full') {
    return <span className={`font-mono text-[11px] ${className}`}>{text}</span>;
  }

  return (
    <span
      className={`shrink-0 rounded border border-emerald-500/30 bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-300 ${className}`}
    >
      {text}
    </span>
  );
}
