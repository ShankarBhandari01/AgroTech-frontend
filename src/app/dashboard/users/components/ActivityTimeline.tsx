'use client';

import { describeActivity, type ActivityTone, type UserActivity } from '@/lib/activity/describe-activity';

/**
 * The dot is the scan column: consequence at a glance, before any reading happens. It is
 * `aria-hidden` because it carries nothing the sentence beside it does not already say in words —
 * "Rejected farmer Musa Ibrahim" is the meaning, and the colour only makes it findable.
 *
 * Colour is spent on outcomes only. Routine work is a solid grey dot rather than a third hue, which
 * keeps green and red meaning something when they appear. `primary` is not an option here anyway —
 * it and `success` are the same emerald, so the two would have been indistinguishable.
 */
const DOT: Record<ActivityTone, string> = {
  positive: 'bg-success',
  negative: 'bg-critical',
  notable: 'bg-muted',
  quiet: 'bg-line',
};

/** Views outnumber everything else, so they step back and let the consequential rows be seen. */
const SENTENCE: Record<ActivityTone, string> = {
  positive: 'text-content',
  negative: 'text-content',
  notable: 'text-content',
  quiet: 'text-muted',
};

/**
 * Address, place and device repeat unchanged across a whole working session, so printing them on
 * every row buries the rows themselves under the least interesting thing on the panel. Shown only
 * where they differ from the row above, the line stops being noise and becomes the signal: it
 * appears exactly when someone moved, switched device, or signed in from somewhere new.
 */
function withProvenanceChanges(activities: UserActivity[]) {
  let previous = '';
  return activities.map((activity) => {
    const described = describeActivity(activity);
    const showProvenance = Boolean(described.provenance) && described.provenance !== previous;
    if (described.provenance) previous = described.provenance;
    return { activity, ...described, showProvenance };
  });
}

export function ActivityTimeline({ activities }: { activities: UserActivity[] }) {
  return (
    <ul className="max-h-80 overflow-y-auto pr-1 divide-y divide-line/60">
      {withProvenanceChanges(activities).map(
        ({ activity, sentence, tone, changes, provenance, showProvenance }) => (
          <li key={activity.id} className="relative py-3 pl-4">
            <span
              aria-hidden
              className={`absolute left-0 top-[1.15rem] h-1.5 w-1.5 rounded-full ${DOT[tone]}`}
            />

            <div className="flex items-baseline justify-between gap-3">
              <p className={`text-xs font-medium leading-5 ${SENTENCE[tone]}`}>{sentence}</p>
              <time
                dateTime={activity.createdAt}
                className="shrink-0 text-[11px] tabular-nums text-faint"
              >
                {new Date(activity.createdAt).toLocaleString([], {
                  dateStyle: 'short',
                  timeStyle: 'short',
                })}
              </time>
            </div>

            {/* The one thing this panel can now show that nothing else in the product can. */}
            {changes.length > 0 && (
              <dl className="mt-1.5 space-y-0.5">
                {changes.map((change) => (
                  <div key={change.field} className="flex flex-wrap items-baseline gap-x-2 text-[11px]">
                    <dt className="text-faint">{change.field}</dt>
                    <dd className="flex items-baseline gap-1.5 font-mono">
                      <span className="text-muted">{change.from}</span>
                      <span aria-label="changed to" className="text-faint">
                        →
                      </span>
                      <span className="font-medium text-content">{change.to}</span>
                    </dd>
                  </div>
                ))}
              </dl>
            )}

            {showProvenance && (
              <p className="mt-1 truncate text-[11px] text-faint" title={provenance}>
                {provenance}
              </p>
            )}
          </li>
        )
      )}
    </ul>
  );
}
