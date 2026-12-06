import { TRPCClientError } from '@trpc/client';
import type { AppRouter } from '@walletwiz/api';

// Codes the API throws with a message written for the user.
const READABLE_CODES = ['NOT_FOUND', 'CONFLICT'];

export function isApiError(error: unknown): error is TRPCClientError<AppRouter> {
  return error instanceof TRPCClientError;
}

export function errorMessage(error: unknown): string {
  if (isApiError(error) && READABLE_CODES.includes(error.data?.code ?? '')) {
    return error.message;
  }
  return 'Something went wrong. Check your connection and try again.';
}
