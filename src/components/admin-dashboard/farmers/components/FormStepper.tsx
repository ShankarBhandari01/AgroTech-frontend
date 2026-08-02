'use client';

import { memo } from 'react';
import { Check } from 'lucide-react';
import clsx from 'clsx';

interface FormStepperProps {
  steps: readonly string[];
  current: number;
  /** Invoked when a step is clicked. By default only earlier (completed) steps are clickable. */
  onStepClick?: (index: number) => void;
  /** Allow jumping to ANY step, not just earlier ones — used in edit mode where all data is loaded. */
  allowAll?: boolean;
}

/**
 * Compact, horizontally-scrollable progress indicator for the add-farmer wizard. Completed steps
 * show a check and are clickable to go back; the current step is emphasised; future steps are muted
 * and inert (unless `allowAll`, e.g. editing an existing record, where every step is reachable).
 * Labels hide on very small screens (dots + current label carry the meaning) so it never overflows
 * a phone width.
 */
export const FormStepper = memo(function FormStepper({ steps, current, onStepClick, allowAll }: FormStepperProps) {
  return (
    <ol className="flex items-center gap-1.5 overflow-x-auto no-scrollbar" aria-label="Progress">
      {steps.map((label, index) => {
        const isDone = index < current;
        const isCurrent = index === current;
        const clickable = !!onStepClick && !isCurrent && (isDone || !!allowAll);
        return (
          <li key={label} className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              disabled={!clickable}
              onClick={clickable ? () => onStepClick!(index) : undefined}
              aria-current={isCurrent ? 'step' : undefined}
              className={clsx(
                'flex items-center gap-2 rounded-full py-1 pl-1 pr-3 transition-colors',
                clickable && 'hover:bg-subtle cursor-pointer',
                !clickable && !isCurrent && 'cursor-default',
              )}
            >
              <span
                className={clsx(
                  'flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold transition-colors',
                  isDone && 'bg-emerald-500 text-white',
                  isCurrent && 'bg-primary-soft border border-primary text-primary-strong',
                  !isDone && !isCurrent && 'bg-subtle border border-line text-faint',
                )}
              >
                {isDone ? <Check className="h-3.5 w-3.5" /> : index + 1}
              </span>
              <span
                className={clsx(
                  'text-xs font-bold whitespace-nowrap',
                  isCurrent ? 'text-content inline' : 'text-faint',
                  !isCurrent && 'hidden sm:inline',
                )}
              >
                {label}
              </span>
            </button>
            {index < steps.length - 1 && (
              <span className={clsx('h-px w-4 sm:w-6 shrink-0', index < current ? 'bg-emerald-400' : 'bg-line')} />
            )}
          </li>
        );
      })}
    </ol>
  );
});
