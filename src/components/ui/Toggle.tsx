import React, { useState } from 'react';

interface ToggleProps {
  checked: boolean;
  onChange: () => void;
  disabled?: boolean;
}

/**
 * Switch with optimistic feedback: it flips immediately on click and defers to the incoming
 * `checked` prop again as soon as that prop changes (i.e. once the mutation lands, or is rejected
 * and the value comes back the same).
 *
 * The override is reset by comparing props during render — React's documented pattern — rather
 * than by an effect that copied the prop into state. The effect version re-rendered twice on every
 * parent update and, worse, would briefly show the stale value in between.
 */
export function Toggle({ checked, onChange, disabled }: ToggleProps) {
  const [optimistic, setOptimistic] = useState<boolean | null>(null);
  const [lastChecked, setLastChecked] = useState(checked);

  if (lastChecked !== checked) {
    setLastChecked(checked);
    setOptimistic(null);
  }

  const value = optimistic ?? checked;

  const handleClick = () => {
    setOptimistic(!value);
    onChange();
  };

  return (
    <button
      type="button"
      role="switch"
      aria-checked={value}
      disabled={disabled}
      onClick={handleClick}
      className={`relative inline-flex h-5 w-9 flex-shrink-0 cursor-pointer items-center justify-center rounded-full focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 transition-colors duration-200 ease-in-out ${
        value ? 'bg-primary' : 'bg-line'
      } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
    >
      <span
        aria-hidden="true"
        className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-surface shadow ring-0 transition duration-200 ease-in-out ${
          value ? 'translate-x-2' : '-translate-x-2'
        }`}
      />
    </button>
  );
}
