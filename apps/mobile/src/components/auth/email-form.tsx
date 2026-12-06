import { fieldErrors, signInSchema, signUpSchema } from '@walletwiz/validators';
import { type ComponentRef, useRef, useState } from 'react';
import { ActivityIndicator, type TextInput, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Text } from '@/components/ui/text';
import { authClient } from '@/lib/auth-client';
import { useThemeColors } from '@/lib/use-theme-colors';

export type AuthMode = 'sign-in' | 'sign-up';

export function EmailForm({ mode, onError }: { mode: AuthMode; onError: (message: string) => void }) {
  const { colors } = useThemeColors();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const emailRef = useRef<ComponentRef<typeof TextInput>>(null);
  const passwordRef = useRef<ComponentRef<typeof TextInput>>(null);

  const isSignUp = mode === 'sign-up';

  function edit(field: string, setValue: (value: string) => void) {
    return (value: string) => {
      setValue(value);
      if (errors[field]) {
        setErrors(({ [field]: _removed, ...rest }) => rest);
      }
    };
  }

  async function submit() {
    onError('');
    if (isSignUp) {
      const parsed = fieldErrors(signUpSchema, { name, email, password });
      if (parsed.errors) {
        setErrors(parsed.errors);
        return;
      }
      await send(() => authClient.signUp.email(parsed.data));
    } else {
      const parsed = fieldErrors(signInSchema, { email, password });
      if (parsed.errors) {
        setErrors(parsed.errors);
        return;
      }
      await send(() => authClient.signIn.email(parsed.data));
    }
  }

  // On success the session updates and the root layout switches to the app.
  async function send(request: () => Promise<{ error: { message?: string } | null }>) {
    setErrors({});
    setSubmitting(true);
    const { error } = await request();
    setSubmitting(false);
    if (error) {
      onError(error.message ?? 'Something went wrong. Please try again.');
    }
  }

  return (
    <View className="gap-4">
      {isSignUp ? (
        <Field label="Name" error={errors.name}>
          <Input
            value={name}
            onChangeText={edit('name', setName)}
            placeholder="Your first name"
            autoComplete="given-name"
            textContentType="givenName"
            returnKeyType="next"
            onSubmitEditing={() => emailRef.current?.focus()}
            className={fieldClass(!!errors.name)}
          />
        </Field>
      ) : null}
      <Field label="Email" error={errors.email}>
        <Input
          ref={emailRef}
          value={email}
          onChangeText={edit('email', setEmail)}
          placeholder="you@example.com"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          keyboardType="email-address"
          textContentType="emailAddress"
          returnKeyType="next"
          onSubmitEditing={() => passwordRef.current?.focus()}
          className={fieldClass(!!errors.email)}
        />
      </Field>
      <Field label="Password" error={errors.password}>
        <Input
          ref={passwordRef}
          value={password}
          onChangeText={edit('password', setPassword)}
          placeholder={isSignUp ? 'At least 8 characters' : 'Your password'}
          secureTextEntry
          autoComplete={isSignUp ? 'new-password' : 'current-password'}
          textContentType={isSignUp ? 'newPassword' : 'password'}
          returnKeyType="go"
          onSubmitEditing={submit}
          className={fieldClass(!!errors.password)}
        />
      </Field>
      <Button className="mt-2 h-[50px] rounded-[14px]" disabled={submitting} onPress={submit}>
        {submitting ? (
          <ActivityIndicator color={colors.primaryForeground} />
        ) : (
          <Text className="text-[17px] font-semibold">{isSignUp ? 'Create account' : 'Sign in'}</Text>
        )}
      </Button>
    </View>
  );
}

function fieldClass(hasError: boolean) {
  return hasError ? 'h-12 rounded-xl border-destructive bg-card' : 'h-12 rounded-xl bg-card';
}

function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <View className="gap-2">
      <Label>{label}</Label>
      {children}
      {error ? <Text className="text-sm text-destructive">{error}</Text> : null}
    </View>
  );
}
