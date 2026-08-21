import { Interceptor, HttpResponse } from "./http-client";

/**
 * Writes whose feedback belongs to the UI, not to this interceptor.
 *
 * The rule below — "toast the server's message on any non-GET" — assumes two things: that every
 * write is something a person just clicked, and that a generic server message is the best thing to
 * say about it. Both fail here.
 *
 *  - Draft autosave is not a click. A draft saves every couple of seconds while someone types, and
 *    each save would raise its own success toast until the screen was a wall of them. It reports
 *    itself inline instead (DraftSaveIndicator), quietly, where the person is already looking.
 *  - Creating a user IS a click, but the screen knows more than the server does: an extension worker
 *    registering a farmer should read "Farmer added", not "User created successfully". Left to the
 *    interceptor it also arrived twice, once from here and once from the composer.
 *
 * Everything on this list raises its own toast at the call site, exactly once, in its own words.
 */
/**
 * Method-aware on purpose. `/admin-dashboard/users/{id}` is a create-sibling for PATCH but a plain
 * delete for DELETE — and Delete User has no toast of its own, so silencing it by path alone would
 * remove the only confirmation that anything happened.
 */
const SILENT_WRITES: Array<{ method?: string; path: RegExp }> = [
  // Every draft write: autosave, create, discard.
  { path: /\/admin-dashboard\/registration-drafts(\/|$|\?)/ },
  // Create a user — the composer says "Farmer added" / "User created" with the role in mind.
  { method: 'POST', path: /\/admin-dashboard\/users(\?|$)/ },
  // Update a user — the composer says "User updated".
  { method: 'PATCH', path: /\/admin-dashboard\/users\/[^/?]+(\?|$)/ },
];

export class NotificationInterceptor implements Interceptor {
  response(response: HttpResponse): HttpResponse {
    const data = response.data;

    // Since errors are already handled globally by React Query's onError and ErrorHandler,
    // this interceptor specifically catches success messages returned from the backend.
    if (response.config.method !== 'GET') {
      const url = response.config.url ?? '';
      const method = (response.config.method ?? '').toUpperCase();
      const silenced = SILENT_WRITES.some(
        (rule) => (!rule.method || rule.method === method) && rule.path.test(url),
      );
      if (silenced) return response;

      if (data && typeof data === 'object' && 'message' in data && typeof data.message === 'string') {
        // Avoid showing generic empty messages
        if (data.message.trim() !== '') {
          if (typeof window !== 'undefined') {
            import('notistack').then(({ enqueueSnackbar }) => {
              enqueueSnackbar(data.message, { variant: 'success' });
            }).catch(console.error);
          }
        }
      }
    }

    return response;
  }
}
