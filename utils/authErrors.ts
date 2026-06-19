// Maps Firebase auth error codes to friendly copy for onboarding
export function getAuthErrorMessage(error: unknown): string {
  const code =
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    typeof (error as { code: unknown }).code === 'string'
      ? (error as { code: string }).code
      : '';

  switch (code) {
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/user-not-found':
      return "We couldn't find an account with that email. Try signing up instead.";
    case 'auth/wrong-password':
      return 'That password is incorrect. Please try again.';
    case 'auth/invalid-credential':
      return 'Incorrect email or password. Please double-check and try again.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try signing in instead.';
    case 'auth/weak-password':
      return 'Choose a stronger password — at least 6 characters.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment and try again.';
    case 'auth/network-request-failed':
      return 'No internet connection. Check your network and try again.';
    case 'auth/user-disabled':
      return 'This account has been disabled. Contact support if you need help.';
    case 'auth/operation-not-allowed':
      return 'This sign-in method is not available right now.';
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'Sign-in was cancelled.';
    case 'auth/account-exists-with-different-credential':
      return 'An account already exists with this email using a different sign-in method.';
    default:
      return 'Something went wrong while signing you in. Please try again.';
  }
}

export function getGoogleSignInErrorMessage(error: unknown): string {
  const message =
    typeof error === 'object' &&
    error !== null &&
    'message' in error &&
    typeof (error as { message: unknown }).message === 'string'
      ? (error as { message: string }).message.toLowerCase()
      : '';

  if (message.includes('cancel') || message.includes('closed')) {
    return 'Google sign-in was cancelled.';
  }

  if (message.includes('network')) {
    return 'No internet connection. Check your network and try again.';
  }

  if (message.includes('play services')) {
    return 'Google Play Services is required for sign-in on this device.';
  }

  return getAuthErrorMessage(error);
}
