'use client';

import React from 'react';

interface ResultCountProps {
  page: number;
  limit: number;
  total: number;
  /** Plural noun for what is being counted, e.g. "production units". */
  noun: string;
  /** True while a background refetch is in flight, so the number can be marked as settling. */
  isFetching?: boolean;
}

/**
 * "Showing 1–20 of 137 production units".
 *
 * Companion to `Pagination`, which renders NOTHING when there is only one page — sensible for the
 * page controls, but it means a list of twelve shows no sign of being paged at all, and reads as a
 * list that simply stops. This always renders, so the size of the result set and which slice of it
 * is on screen are visible whether or not there is a second page to go to.
 */
export function ResultCount({ page, limit, total, noun, isFetching }: ResultCountProps) {
  if (total === 0) return null;

  const from = (page - 1) * limit + 1;
  const to = Math.min(page * limit, total);
  // One page: the range is the whole set, and "Showing 1–12 of 12" is noise next to "12 units".
  const range = total <= limit ? `${total}` : `${from}–${to} of ${total}`;

  return (
    <p className="px-1 text-xs text-muted" aria-live="polite">
      {total <= limit ? `${range} ${noun}` : `Showing ${range} ${noun}`}
      {isFetching && <span className="ml-2 text-faint">updating…</span>}
    </p>
  );
}
