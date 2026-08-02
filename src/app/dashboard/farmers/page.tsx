import { redirect } from 'next/navigation';

/**
 * The standalone Farmer Profiles page was consolidated into User Management (Phase 1). The farmer
 * directory + ML risk workspace now live under the "Farmers & Risk" tab there. This route just
 * redirects so old links / bookmarks land in the right place instead of 404-ing.
 */
export default function FarmersRedirect() {
  redirect('/dashboard/users?tab=farmers');
}
