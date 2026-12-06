import Constants from 'expo-constants';

const SERVER_PORT = 3000;

/**
 * URL of apps/server.
 * Production builds set EXPO_PUBLIC_API_URL. In development the server runs on
 * the same machine as Metro, so we reuse Metro's host (works on the simulator
 * and on a phone on the same Wi-Fi).
 */
export function getBaseUrl(): string {
  const configured = process.env.EXPO_PUBLIC_API_URL;
  if (configured) {
    return configured.replace(/\/$/, '');
  }

  const metroHost = Constants.expoConfig?.hostUri?.split(':')[0];
  if (!metroHost) {
    throw new Error('Cannot find the API server. Set EXPO_PUBLIC_API_URL in apps/mobile/.env.');
  }
  return `http://${metroHost}:${SERVER_PORT}`;
}
