import { authApi, AuthUserSummary } from '../lib/api';

interface GoogleTokenResponse {
  access_token?: string;
  error?: string;
}

interface GoogleAccountsApi {
  accounts?: {
    oauth2?: {
      initTokenClient: (config: {
        client_id: string;
        scope: string;
        callback: (resp: GoogleTokenResponse) => void;
      }) => { requestAccessToken: () => void };
    };
  };
}

/**
 * Opens Google Identity Services OAuth2 token popup and exchanges the
 * verified token with the HerLytics backend (`/v1/auth/google`).
 */
export function signInWithGooglePopup(): Promise<{
  accessToken: string;
  user: AuthUserSummary;
}> {
  const clientId = (
    (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined) || ''
  ).trim();

  if (!clientId || clientId.startsWith('replace_with_')) {
    return Promise.reject(
      new Error(
        'Google Sign-In needs VITE_GOOGLE_CLIENT_ID configured in .env.',
      ),
    );
  }

  const googleObj = (window as unknown as { google?: GoogleAccountsApi })
    .google;
  const initTokenClient = googleObj?.accounts?.oauth2?.initTokenClient;

  if (!initTokenClient) {
    return Promise.reject(
      new Error(
        'Google Sign-In script is still loading. Please try again in a moment.',
      ),
    );
  }

  return new Promise((resolve, reject) => {
    const client = initTokenClient({
      client_id: clientId,
      scope: 'openid email profile',
      callback: async (resp) => {
        if (resp.error || !resp.access_token) {
          reject(
            new Error(
              'Google sign-in was cancelled or failed. Please try again.',
            ),
          );
          return;
        }
        try {
          const result = await authApi.googleLogin(resp.access_token);
          resolve(result);
        } catch (err) {
          reject(err);
        }
      },
    });

    client.requestAccessToken();
  });
}
