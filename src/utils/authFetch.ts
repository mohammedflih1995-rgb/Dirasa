import { auth, ensureAuth } from '../firebase';

export const AUTH_ERROR_MESSAGE = 'تعذّر التحقق من هويتك، أعد تحميل الصفحة';

export async function authFetch(
  url: RequestInfo | URL,
  init: RequestInit = {}
): Promise<Response> {
  let token: string | null = null;

  try {
    const user = (await ensureAuth()) || auth.currentUser;
    if (user) {
      token = await user.getIdToken();
    }
  } catch (err) {
    console.error('Failed to acquire Firebase ID token:', err);
    token = null;
  }

  const headers = new Headers(init.headers);
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  let response = await fetch(url, {
    ...init,
    headers,
  });

  if (response.status === 401 && auth.currentUser) {
    try {
      const refreshedToken = await auth.currentUser.getIdToken(true);
      if (refreshedToken) {
        const retryHeaders = new Headers(init.headers);
        retryHeaders.set('Authorization', `Bearer ${refreshedToken}`);
        response = await fetch(url, {
          ...init,
          headers: retryHeaders,
        });
      }
    } catch (refreshErr) {
      console.error('Failed to refresh Firebase ID token:', refreshErr);
    }
  }

  return response;
}
