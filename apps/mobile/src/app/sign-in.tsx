import { useState } from 'react';
import { Keyboard, KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EmailForm, type AuthMode } from '@/components/auth/email-form';
import { SocialButtons } from '@/components/auth/social-buttons';
import { LogoMark } from '@/components/logo';
import { Text } from '@/components/ui/text';

export default function SignInScreen() {
  const insets = useSafeAreaInsets();
  const [mode, setMode] = useState<AuthMode>('sign-in');
  const [error, setError] = useState('');

  const isSignUp = mode === 'sign-up';

  return (
    <KeyboardAvoidingView
      className="flex-1 bg-background"
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        contentContainerClassName="flex-grow justify-center gap-8 px-6"
        contentContainerStyle={{ paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 }}
        keyboardShouldPersistTaps="handled">
        <View className="items-center gap-4">
          <LogoMark />
          <View className="items-center gap-1.5">
            <Text className="text-3xl font-bold tracking-tight">
              {isSignUp ? 'Create your account' : 'Welcome back'}
            </Text>
            <Text className="text-center text-muted-foreground">
              Budgets, receipts and shared groceries in one place.
            </Text>
          </View>
        </View>

        <View className="gap-5">
          <SocialButtons onError={setError} />
          {/* key resets the form fields when switching modes */}
          <EmailForm key={mode} mode={mode} onError={setError} />
          {error ? (
            <View className="rounded-xl bg-destructive/10 px-4 py-3">
              <Text className="text-sm text-destructive">{error}</Text>
            </View>
          ) : null}
        </View>

        <Pressable
          className="items-center py-2"
          onPress={() => {
            // Blur first so iOS removes its strong-password overlay with the old field.
            Keyboard.dismiss();
            setError('');
            setMode(isSignUp ? 'sign-in' : 'sign-up');
          }}>
          <Text className="text-muted-foreground">
            {isSignUp ? 'Already have an account? ' : 'New to WalletWiz? '}
            <Text className="font-semibold text-primary">{isSignUp ? 'Sign in' : 'Create one'}</Text>
          </Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
