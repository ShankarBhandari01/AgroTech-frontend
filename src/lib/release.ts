/**
 * What this build calls itself. One source of truth for the version and the release stage.
 *
 * Both were previously typed by hand into three components — the sidebar badge, the sign-in page
 * and the registration page — which is how the marker came to read `v2.4.0 PRO` while the product
 * was at 1.1.0 and in beta. Two claims about the product, wrong in the same places, because
 * changing them meant remembering all three.
 *
 * The version comes from package.json at build time (see next.config.js), so a release bump moves
 * it without anyone editing a component. The stage is the one value still set deliberately: leaving
 * beta is a decision someone makes, not something a version number can infer.
 */

/** Set to null when the product leaves beta — the badge then disappears everywhere at once. */
export const RELEASE_STAGE: string | null = 'BETA';

/** Falls back rather than rendering "vundefined" if the build-time value is ever missing. */
export const APP_VERSION = process.env.NEXT_PUBLIC_APP_VERSION ?? '';

/** "v1.1.0 BETA" — or just "v1.1.0" once RELEASE_STAGE is null. */
export const RELEASE_LABEL = [APP_VERSION && `v${APP_VERSION}`, RELEASE_STAGE]
  .filter(Boolean)
  .join(' ');
