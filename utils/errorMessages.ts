// Generic friendly messages for non-auth errors
export function getFriendlyErrorMessage(
  error: unknown,
  fallback = 'Something went wrong. Please try again.',
): string {
  if (typeof error === 'object' && error !== null && 'message' in error) {
    const message = String((error as { message: unknown }).message);

    if (message.includes('network') || message.includes('Network')) {
      return 'No internet connection. Check your network and try again.';
    }

    if (message.includes('permission') || message.includes('Permission')) {
      return "You don't have permission to do that.";
    }
  }

  return fallback;
}
