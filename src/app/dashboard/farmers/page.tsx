import { redirect } from 'next/navigation';

/**
 * The standalone Farmer Profiles page was consolidated into User Management. Farmers now live in the
 * unified Directory (type filter = Farmers, with risk triage); there's no separate tab any more, so
 * this route redirects old links / bookmarks to the directory instead of 404-ing.
 */
export default function FarmersRedirect() {
  redirect('/dashboard/users?tab=directory');
}
