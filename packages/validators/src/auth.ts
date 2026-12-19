import { z } from 'zod';

const userNameSchema = z
  .string()
  .trim()
  .min(1, 'Enter your name')
  .max(60, 'Keep it under 60 characters');

export const signInSchema = z.object({
  email: z.email('Enter a valid email address').trim().toLowerCase(),
  password: z.string().min(1, 'Enter your password'),
});
export type SignInInput = z.infer<typeof signInSchema>;

export const signUpSchema = z.object({
  name: userNameSchema,
  email: z.email('Enter a valid email address').trim().toLowerCase(),
  password: z.string().min(8, 'Use at least 8 characters').max(128),
});
export type SignUpInput = z.infer<typeof signUpSchema>;

export const setNameSchema = z.object({ name: userNameSchema });
