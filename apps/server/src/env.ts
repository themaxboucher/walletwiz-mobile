import { z } from 'zod';

// Empty strings in .env count as "not set".
const optional = z
  .string()
  .optional()
  .transform((value) => (value ? value : undefined));

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  DATABASE_URL: z.url(),
  BETTER_AUTH_SECRET: z.string().min(32, 'Generate one with: openssl rand -base64 32'),
  BETTER_AUTH_URL: z.url(),
  GOOGLE_CLIENT_ID: optional,
  GOOGLE_CLIENT_SECRET: optional,
  APPLE_CLIENT_ID: optional,
  APPLE_CLIENT_SECRET: optional,
  APPLE_APP_BUNDLE_IDENTIFIER: optional,
  OPENROUTER_API_KEY: optional,
  OPENROUTER_MODEL: optional.transform((model) => model ?? 'anthropic/claude-sonnet-5.5'),
  BLOB_READ_WRITE_TOKEN: optional,
  // Both set by Vercel: the connected Blob store, and "1" when running there.
  BLOB_STORE_ID: optional,
  VERCEL: optional,
});

export const env = schema.parse(process.env);
