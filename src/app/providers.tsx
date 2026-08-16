'use client';

import { ReactNode, useState } from 'react';
import {
  QueryCache,
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query';
import { SnackbarProvider, enqueueSnackbar } from 'notistack';

import AuthGuard from '@/components/auth/AuthGuard';
import { ThemeProvider } from '@/components/theme/ThemeProvider';
import SessionProvider from '@/components/providers/SessionProvider';
import { ConfirmDialogProvider } from '@/components/dialog-box/ConfirmDialogProvider';
import { GlobalLoader } from '@/components/ui/GlobalLoader';
import { ErrorHandler } from '@/lib';

export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        queryCache: new QueryCache({
          onError: (error: any, query) => {
            const apiError = ErrorHandler.handle(error);
            // 401/403 are routine here — a non-admin loading a hub that also fires admin-only
            // queries hits them by design, and AuthGuard already handles a dead session. Toasting
            // every one of them buried real errors under a wall of snackbars.
            if (apiError.status === 401 || apiError.status === 403) return;
            // Only surface a failure the user is actually waiting on. A background refetch that
            // fails while cached data is still on screen doesn't need to interrupt anyone.
            if (query.state.data !== undefined) return;
            enqueueSnackbar(apiError.message, { variant: 'error' });
          },
        }),

        defaultOptions: {
          queries: {
            retry: false, // Retry logic is centralized in HttpClient (RetryInterceptor)
            staleTime: 5 * 60 * 1000,
            // Keep fetched data in memory for 30m after it goes unused so switching
            // tabs / reopening panels serves instantly from cache instead of refetching.
            gcTime: 30 * 60 * 1000,
            refetchOnWindowFocus: false,
            refetchOnReconnect: false,
          },
        },
      })
  );

  return (
    <SnackbarProvider
      maxSnack={3}
      preventDuplicate
      autoHideDuration={4000}
      anchorOrigin={{
        vertical: 'top',
        horizontal: 'right',
      }}
    >
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <GlobalLoader />
          <SessionProvider>
            <ConfirmDialogProvider>
              <AuthGuard>{children}</AuthGuard>
            </ConfirmDialogProvider>
          </SessionProvider>
        </ThemeProvider>
      </QueryClientProvider>
    </SnackbarProvider>
  );
}