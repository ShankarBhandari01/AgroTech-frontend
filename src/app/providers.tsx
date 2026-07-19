'use client';

import { ReactNode, useState } from 'react';
import {
  QueryCache,
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query';
import { SnackbarProvider, enqueueSnackbar } from 'notistack';

import AuthGuard from '@/components/auth/AuthGuard';
import { ConfirmDialogProvider } from '@/components/dialog-box/ConfirmDialogProvider';
import { ErrorHandler } from '@/lib';

export function Providers({ children }: { children: ReactNode }) {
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
            retry: 2,
            staleTime: 5 * 60 * 1000,
            refetchOnWindowFocus: false,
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
        <ConfirmDialogProvider>
          <AuthGuard>{children}</AuthGuard>
        </ConfirmDialogProvider>
      </QueryClientProvider>
    </SnackbarProvider>
  );
}