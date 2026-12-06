import { expo } from '@better-auth/expo';
import { db } from '@walletwiz/db/client';
import * as schema from '@walletwiz/db/schema';
import { betterAuth, type BetterAuthOptions } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';

export const APP_SCHEME = 'walletwiz';

export interface AuthConfig {
  /** Public URL of the server, e.g. http://localhost:3000 */
  baseUrl: string;
  secret: string;
  isProduction: boolean;
  google?: { clientId: string; clientSecret: string };
  apple?: { clientId: string; clientSecret: string; appBundleIdentifier: string };
}

export function initAuth(config: AuthConfig) {
  const socialProviders: BetterAuthOptions['socialProviders'] = {};
  if (config.google) {
    socialProviders.google = config.google;
  }
  if (config.apple) {
    socialProviders.apple = config.apple;
  }

  const trustedOrigins = [`${APP_SCHEME}://`, 'https://appleid.apple.com'];
  if (!config.isProduction) {
    // Expo Go and dev builds served from Metro use exp:// deep links.
    trustedOrigins.push('exp://', 'exp://**', 'exp://192.168.*.*:*/**');
  }

  return betterAuth({
    baseURL: config.baseUrl,
    secret: config.secret,
    database: drizzleAdapter(db, { provider: 'pg', schema }),
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
    },
    socialProviders,
    account: {
      accountLinking: {
        enabled: true,
        trustedProviders: ['google', 'apple'],
      },
    },
    user: {
      additionalFields: {
        currency: { type: 'string', required: false, defaultValue: 'CAD', input: false },
      },
    },
    trustedOrigins,
    plugins: [expo()],
  });
}

export type Auth = ReturnType<typeof initAuth>;
export type Session = Auth['$Infer']['Session'];
