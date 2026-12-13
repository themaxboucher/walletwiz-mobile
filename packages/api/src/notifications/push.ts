import { and, eq, gt, inArray } from '@walletwiz/db';
import type { Database } from '@walletwiz/db/client';
import { pushToken, session } from '@walletwiz/db/schema';
import { z } from 'zod';

export interface PushMessage {
  title: string;
  body: string;
  /** The screen in the app that opens when you tap it. */
  url: string;
  /** Don't show it while the app is open. */
  hideWhileOpen?: boolean;
}

// https://docs.expo.dev/push-notifications/sending-notifications/
const SEND_URL = 'https://exp.host/--/api/v2/push/send';

const answerSchema = z.object({
  /** One per message, in the same order. */
  data: z.array(
    z.object({
      status: z.enum(['ok', 'error']),
      message: z.string().optional(),
      details: z.object({ error: z.string().optional() }).optional(),
    }),
  ),
});

/** The phones the user is signed in on that allow notifications. */
export async function getPushTokens(db: Database, userId: string) {
  const rows = await db
    .select({ token: pushToken.token })
    .from(pushToken)
    .innerJoin(session, eq(session.id, pushToken.sessionId))
    .where(and(eq(session.userId, userId), gt(session.expiresAt, new Date())));
  return rows.map(({ token }) => token);
}

export async function sendPush(
  db: Database,
  tokens: string[],
  { title, body, url, hideWhileOpen = false }: PushMessage,
) {
  if (tokens.length === 0) {
    return;
  }
  const response = await fetch(SEND_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(
      tokens.map((to) => ({ to, title, body, sound: 'default', data: { url, hideWhileOpen } })),
    ),
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) {
    throw new Error(`Expo refused a notification (${response.status}): ${await response.text()}`);
  }

  const { data: results } = answerSchema.parse(await response.json());
  const uninstalled: string[] = [];
  results.forEach(({ status, message, details }, index) => {
    if (details?.error === 'DeviceNotRegistered') {
      uninstalled.push(tokens[index]!);
    } else if (status === 'error') {
      console.error('A notification wasn’t sent:', message);
    }
  });
  if (uninstalled.length > 0) {
    await db.delete(pushToken).where(inArray(pushToken.token, uninstalled));
  }
}
