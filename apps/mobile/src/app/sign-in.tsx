import { useState } from 'react';
import { Keyboard, KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EmailForm, type AuthMode } from '@/components/auth/email-form';
import { SocialButtons } from '@/components/auth/social-buttons';
import { ErrorBox } from '@/components/feedback';
import { LogoMark } from '@/components/logo';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import { haptics } from '@/lib/haptics';

export default function SignInScreen() {
  const insets = useSafeAreaInsets();
  const [mode, setMode] = useState<AuthMode>('sign-in');
  const [error, setError] = useState('');

  const isSignUp = mode === 'sign-up';

  function showError(message: string) {
    setError(message);
    if (message) haptics.error();
  }

  return (
    // Top padding outside the scroll view, so the form never scrolls under the clock.
    <KeyboardAvoidingView
      className="flex-1 bg-background"
      style={{ paddingTop: insets.top }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerClassName="flex-grow justify-center gap-8 px-6 pt-6"
        contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        <View className="items-center gap-4">
          <LogoMark size={64} />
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
          <SocialButtons onError={showError} />
          {/* key resets the form fields when switching modes */}
          <EmailForm key={mode} mode={mode} onError={showError} />
          {error ? <ErrorBox message={error} /> : null}
        </View>

        <Pressable
          className="items-center py-2"
          onPress={() => {
            // Blur first so iOS removes its strong-password overlay with the old field.
            Keyboard.dismiss();
            setError('');
            setMode(isSignUp ? 'sign-in' : 'sign-up');
          }}
        >
          <Text className="text-muted-foreground">
            {isSignUp ? 'Already have an account? ' : 'New to WalletWiz? '}
            <Text className="font-semibold text-primary">
              {isSignUp ? 'Sign in' : 'Create one'}
            </Text>
          </Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
