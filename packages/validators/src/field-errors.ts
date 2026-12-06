import type { z } from 'zod';

/** Field errors keyed by field name, first message only. */
export function fieldErrors<T extends z.ZodType>(
  schema: T,
  input: unknown,
): { data: z.infer<T>; errors: null } | { data: null; errors: Record<string, string> } {
  const result = schema.safeParse(input);
  if (result.success) {
    return { data: result.data, errors: null };
  }
  const errors: Record<string, string> = {};
  for (const issue of result.error.issues) {
    const key = String(issue.path[0] ?? 'form');
    errors[key] ??= issue.message;
  }
  return { data: null, errors };
}
