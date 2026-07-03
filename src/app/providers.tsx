'use client';

import { ReactNode, useState } from 'react';
import {
  QueryClient,
  QueryClientProvider,
  QueryCache,
} from '@tanstack/react-query';

import { useNotificationStore } from '@/lib/notifications/notification.store';
import AuthGuard from '@/components/auth/AuthGuard';
import { ConfirmDialogProvider } from '@/components/dialog-box/ConfirmDialogProvider';

export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(() =>
    new QueryClient({
      queryCache: new QueryCache({
        onError: (error: any) => {
          const message =
            error?.status === 401
              ? "Session expired. Please login again."
              : error?.status === 403
                ? "You don't have permission."
                : error?.message || "Unexpected error";

          useNotificationStore.getState().add({
            type: 'error',
            message,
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
    <QueryClientProvider client={queryClient}>
      <ConfirmDialogProvider>
        <AuthGuard>{children}</AuthGuard>
      </ConfirmDialogProvider>
    </QueryClientProvider>
  );
}