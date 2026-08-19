/**
 * Turns an audit row into the sentence a person actually wants to read.
 *
 * The backend stores facts — `APPROVE`, `farmer`, `Musa Ibrahim`. A reader wants "Approved farmer
 * Musa Ibrahim". That translation lives here rather than in the component so it can be tested
 * without a DOM, and so the same phrasing can be reused by the audit table without the two drifting
 * into describing the same event differently.
 *
 * Every field is optional on purpose. Rows written before the enrichment landed have an HTTP verb
 * where the action type should be and nothing else at all, and they still have to render as
 * something a person can read.
 */

/** How much weight a row carries visually. Consequence, not category. */
export type ActivityTone = 'positive' | 'negative' | 'notable' | 'quiet';

export interface ActivityRow {
  actionType?: string | null;
  action?: string | null;
  entityType?: string | null;
  entityLabel?: string | null;
  changes?: string | null;
  ipAddress?: string | null;
  geoCountry?: string | null;
  geoRegion?: string | null;
  geoCity?: string | null;
  deviceType?: string | null;
  osName?: string | null;
  browserName?: string | null;
  status?: string | null;
}

/** A row as the activity endpoint returns it. Mirrors the backend's `UserActivityLog`. */
export interface UserActivity extends ActivityRow {
  id: string;
  createdAt: string;
  resource?: string | null;
  resourceId?: string | null;
  userAgent?: string | null;
}

export interface FieldChange {
  field: string;
  from: string;
  to: string;
}

export interface DescribedActivity {
  /** "Approved farmer Musa Ibrahim" */
  sentence: string;
  tone: ActivityTone;
  /** Field-level before/after, empty when the row records no change. */
  changes: FieldChange[];
  /** "41.58.120.9 · Kaduna, NG · Chrome on Android" — empty string when nothing is known. */
  provenance: string;
}

/**
 * Past tense, because every row describes something that already happened. `VIEW` is "Viewed"
 * rather than "Read" so the vocabulary matches what the interface calls the action elsewhere.
 *
 * A failed row gets its own wording rather than the same sentence in a different colour. "Signed in"
 * on a failed attempt is simply untrue, and an audit trail is the last place to let styling carry a
 * meaning the words contradict.
 */
const VERBS: Record<string, { done: string; failed: string }> = {
  CREATE: { done: 'Created', failed: 'Failed to create' },
  UPDATE: { done: 'Updated', failed: 'Failed to update' },
  DELETE: { done: 'Deleted', failed: 'Failed to delete' },
  VIEW: { done: 'Viewed', failed: 'Failed to open' },
  APPROVE: { done: 'Approved', failed: 'Failed to approve' },
  REJECT: { done: 'Rejected', failed: 'Failed to reject' },
  REVIEW: { done: 'Reviewed', failed: 'Failed to review' },
  LOGIN: { done: 'Signed in', failed: 'Sign-in failed' },
  LOGOUT: { done: 'Signed out', failed: 'Sign-out failed' },
};

/**
 * Colour carries consequence, not category — so an approval and a rejection read differently at a
 * glance, and the views that dominate by volume stay quiet enough that the rest can be seen past
 * them. Without that, view logging would make this card harder to read, not richer.
 */
const TONES: Record<string, ActivityTone> = {
  APPROVE: 'positive',
  CREATE: 'positive',
  LOGIN: 'notable',
  UPDATE: 'notable',
  REVIEW: 'notable',
  REJECT: 'negative',
  DELETE: 'negative',
  VIEW: 'quiet',
  LOGOUT: 'quiet',
};

/** `farmer` -> `farmer`, `extension-worker` -> `extension worker`. Never shown to a reader raw. */
function readableEntity(entityType?: string | null): string {
  return (entityType ?? '').replace(/[-_]/g, ' ').trim().toLowerCase();
}

function parseChanges(raw?: string | null): FieldChange[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as Record<string, { from?: unknown; to?: unknown }>;
    return Object.entries(parsed)
      .filter(([, value]) => value && typeof value === 'object')
      .map(([field, value]) => ({
        field: field.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase(),
        from: value.from === null || value.from === undefined ? '—' : String(value.from),
        to: value.to === null || value.to === undefined ? '—' : String(value.to),
      }));
  } catch {
    // A malformed diff is a reason to show the rest of the row, not to lose it.
    return [];
  }
}

function joinProvenance(row: ActivityRow): string {
  const place = [row.geoCity, row.geoRegion, row.geoCountry].filter(Boolean).join(', ');
  const client = [row.browserName, row.osName].filter(Boolean).join(' on ');
  return [row.ipAddress, place, client].filter(Boolean).join(' · ');
}

export function describeActivity(row: ActivityRow): DescribedActivity {
  // Falls back to whatever the row has. Pre-enrichment rows carry an HTTP verb in `action` and
  // nothing else, and "POST" is still better than an empty line.
  const key = (row.actionType ?? row.action ?? '').toUpperCase();
  const failed = row.status?.toUpperCase() === 'FAILED';
  const plain = key ? key.charAt(0) + key.slice(1).toLowerCase() : 'Activity';
  const verb = VERBS[key]?.[failed ? 'failed' : 'done'] ?? (failed ? `${plain} failed` : plain);

  const entity = readableEntity(row.entityType);
  const label = row.entityLabel?.trim();

  const sentence = [verb, entity || null, label || null].filter(Boolean).join(' ');

  return {
    sentence,
    // A failed attempt reads as negative regardless of what was attempted — a refused delete and a
    // failed sign-in are both things a reader is scanning for.
    tone: failed ? 'negative' : TONES[key] ?? 'notable',
    changes: parseChanges(row.changes),
    provenance: joinProvenance(row),
  };
}
