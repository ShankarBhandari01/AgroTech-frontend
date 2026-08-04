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

export function Providers({
  children,
  accessToken,
  refreshToken,
}: {
  children: ReactNode;
  accessToken?: string;
  refreshToken?: string;
}) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        queryCache: new QueryCache({
          onError: (error: any) => {
            const apiError = ErrorHandler.handle(error);
            enqueueSnackbar(apiError.message, {
              variant: 'error',
            });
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
          <SessionProvider accessToken={accessToken} refreshToken={refreshToken}>
            <ConfirmDialogProvider>
              <AuthGuard>{children}</AuthGuard>
            </ConfirmDialogProvider>
          </SessionProvider>
        </ThemeProvider>
      </QueryClientProvider>
    </SnackbarProvider>
  );
}