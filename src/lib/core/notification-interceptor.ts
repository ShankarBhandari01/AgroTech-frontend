import { Interceptor, HttpResponse } from "./http-client";


export class NotificationInterceptor implements Interceptor {
  response(response: HttpResponse): HttpResponse {
    const data = response.data;
    
    // Since errors are already handled globally by React Query's onError and ErrorHandler,
    // this interceptor specifically catches success messages returned from the backend.
    if (response.config.method !== 'GET') {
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
