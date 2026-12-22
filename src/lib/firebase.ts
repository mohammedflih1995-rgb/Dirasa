import {
  signInWithPopup,
  linkWithPopup,
  GoogleAuthProvider,
  onAuthStateChanged,
  User,
  signOut,
} from 'firebase/auth';
import { app, auth } from '../firebase';

export { app, auth };

export const googleAuthProvider = new GoogleAuthProvider();

// Google Workspace Scopes
export const WORKSPACE_SCOPES = [
  'https://www.googleapis.com/auth/classroom.courses.readonly',
  'https://www.googleapis.com/auth/classroom.coursework.me.readonly',
  'https://www.googleapis.com/auth/classroom.announcements.readonly',
  'https://www.googleapis.com/auth/spreadsheets',
  'https://www.googleapis.com/auth/calendar.events',
  'https://www.googleapis.com/auth/tasks',
  'https://www.googleapis.com/auth/drive.file',
  'https://www.googleapis.com/auth/drive.metadata.readonly',
];

WORKSPACE_SCOPES.forEach((scope) => {
  googleAuthProvider.addScope(scope);
});

let isSigningIn = false;
let cachedAccessToken: string | null = null;

export interface GoogleSignInResult {
  user: User;
  accessToken: string;
  notice?: string;
}

function isUserCancelledPopup(error: any): boolean {
  return (
    error?.code === 'auth/popup-closed-by-user' ||
    error?.code === 'auth/cancelled-popup-request'
  );
}

function getFriendlyGoogleAuthError(error: any): string {
  const code = error?.code || '';
  if (code === 'auth/popup-blocked') {
    return 'تم حظر نافذة تسجيل الدخول من المتصفح، يرجى السماح بالنوافذ المنبثقة والمحاولة مجدداً.';
  }
  if (code === 'auth/network-request-failed') {
    return 'تعذر الاتصال بالإنترنت أثناء تسجيل الدخول بحساب Google، يرجى التحقق من الشبكة والمحاولة مجدداً.';
  }
  if (code === 'auth/unauthorized-domain') {
    return 'هذا النطاق غير مصرح به لتسجيل الدخول بحساب Google حالياً.';
  }
  if (code === 'auth/operation-not-allowed') {
    return 'تسجيل الدخول بحساب Google غير مفعّل في إعدادات المشروع.';
  }
  if (code === 'auth/account-exists-with-different-credential') {
    return 'يوجد حساب مسجل مسبقاً بنفس البريد الإلكتروني بطريقة دخول أخرى.';
  }
  return 'تعذر إتمام تسجيل الدخول بحساب Google حالياً، يرجى المحاولة مرة أخرى.';
}

export const initAuth = (
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: () => void
) => {
  return onAuthStateChanged(auth, async (user: User | null) => {
    if (user && !user.isAnonymous) {
      if (cachedAccessToken) {
        if (onAuthSuccess) onAuthSuccess(user, cachedAccessToken);
      } else if (!isSigningIn) {
        // Token must be retrieved via sign-in popup for Workspace APIs
        if (onAuthSuccess) {
          // If we have user but no workspace token yet, call success without token
          onAuthSuccess(user, '');
        }
      }
    } else {
      cachedAccessToken = null;
      if (onAuthFailure) onAuthFailure();
    }
  });
};

export const signInWithGoogleWorkspace = async (): Promise<GoogleSignInResult | null> => {
  try {
    isSigningIn = true;
    const currentUser = auth.currentUser;

    if (currentUser && currentUser.isAnonymous) {
      try {
        const linked = await linkWithPopup(currentUser, googleAuthProvider);
        const credential = GoogleAuthProvider.credentialFromResult(linked);
        cachedAccessToken = credential?.accessToken || '';
        return { user: linked.user, accessToken: cachedAccessToken };
      } catch (linkError: any) {
        if (isUserCancelledPopup(linkError)) {
          return null;
        }
        if (linkError?.code === 'auth/credential-already-in-use') {
          try {
            const existingResult = await signInWithPopup(auth, googleAuthProvider);
            const credential = GoogleAuthProvider.credentialFromResult(existingResult);
            cachedAccessToken = credential?.accessToken || '';
            return {
              user: existingResult.user,
              accessToken: cachedAccessToken,
              notice: 'تم الدخول إلى حسابك السابق، بيانات هذه الجلسة المؤقتة لن تُدمج',
            };
          } catch (signInErr: any) {
            if (isUserCancelledPopup(signInErr)) {
              return null;
            }
            console.warn('Google Sign-In fallback warning:', signInErr?.message || signInErr);
            throw new Error(getFriendlyGoogleAuthError(signInErr));
          }
        }
        console.warn('Google account linking warning:', linkError?.message || linkError);
        throw new Error(getFriendlyGoogleAuthError(linkError));
      }
    }

    const result = await signInWithPopup(auth, googleAuthProvider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      console.warn('Google credential returned without accessToken, using standard auth');
      cachedAccessToken = '';
    } else {
      cachedAccessToken = credential.accessToken;
    }
    return { user: result.user, accessToken: cachedAccessToken || '' };
  } catch (error: any) {
    if (isUserCancelledPopup(error)) {
      return null;
    }
    if (error instanceof Error && error.message && !(error as { code?: unknown }).code) {
      throw error;
    }
    console.warn('Google Sign-In warning:', error?.message || error);
    throw new Error(getFriendlyGoogleAuthError(error));
  } finally {
    isSigningIn = false;
  }
};

export const getCachedAccessToken = (): string | null => {
  return cachedAccessToken;
};

export const setCachedAccessToken = (token: string | null) => {
  cachedAccessToken = token;
};

export const logoutGoogle = async () => {
  await signOut(auth);
  cachedAccessToken = null;
};
