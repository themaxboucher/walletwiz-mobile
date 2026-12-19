import { useQuery } from '@tanstack/react-query';
import * as AppleAuthentication from 'expo-apple-authentication';
import Constants from 'expo-constants';
import { useEffect, useState } from 'react';
import { Platform, View } from 'react-native';

import { GoogleLogo } from '@/components/auth/google-logo';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Text } from '@/components/ui/text';
import { authClient } from '@/lib/auth-client';
import { haptics } from '@/lib/haptics';
import { useTRPC } from '@/lib/trpc';
import { useThemeColors } from '@/lib/use-theme-colors';

/**
 * Apple and Google sign-in. Each button only shows once the server has that
 * provider's credentials (see .env.example).
 */
export function SocialButtons({ onError }: { onError: (message: string) => void }) {
  const trpc = useTRPC();
  const providers = useQuery(trpc.authProviders.queryOptions());
  const appleAvailable = useAppleSignInAvailable();

  // Off in builds for a free Apple account (see app.config.ts).
  const showApple =
    providers.data?.apple && appleAvailable && Constants.expoConfig?.ios?.usesAppleSignIn;
  const showGoogle = providers.data?.google;
  if (!showApple && !showGoogle) {
    return null;
  }

  return (
    <View className="gap-5">
      <View className="gap-3">
        {showApple ? <AppleButton onError={onError} /> : null}
        {showGoogle ? <GoogleButton onError={onError} /> : null}
      </View>
      <OrDivider />
    </View>
  );
}

function OrDivider() {
  return (
    <View className="flex-row items-center gap-3">
      <Separator className="flex-1" />
      <Text className="text-xs uppercase tracking-wider text-muted-foreground">or use email</Text>
      <Separator className="flex-1" />
    </View>
  );
}

function useAppleSignInAvailable() {
  const [available, setAvailable] = useState(false);
  useEffect(() => {
    if (Platform.OS === 'ios') {
      AppleAuthentication.isAvailableAsync().then(setAvailable, () => setAvailable(false));
    }
  }, []);
  return available;
}

function AppleButton({ onError }: { onError: (message: string) => void }) {
  const { scheme } = useThemeColors();

  async function signInWithApple() {
    haptics.tap(); // Apple's own button, so it doesn't come with one.
    try {
      const credential = await AppleAuthentication.signInAsync({
        requestedScopes: [
          AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
          AppleAuthentication.AppleAuthenticationScope.EMAIL,
        ],
      });
      if (!credential.identityToken) {
        onError('Apple did not return a sign-in token. Please try again.');
        return;
      }
      const { error } = await authClient.signIn.social({
        provider: 'apple',
        idToken: { token: credential.identityToken },
      });
      if (error) {
        onError(error.message ?? 'Apple sign-in failed.');
      }
    } catch (error) {
      const code = (error as { code?: string }).code;
      if (code !== 'ERR_REQUEST_CANCELED') {
        onError('Apple sign-in failed. Please try again.');
      }
    }
  }

  return (
    <AppleAuthentication.AppleAuthenticationButton
      buttonType={AppleAuthentication.AppleAuthenticationButtonType.CONTINUE}
      buttonStyle={
        scheme === 'dark'
          ? AppleAuthentication.AppleAuthenticationButtonStyle.WHITE
          : AppleAuthentication.AppleAuthenticationButtonStyle.BLACK
      }
      cornerRadius={25}
      style={{ height: 50, width: '100%' }}
      onPress={signInWithApple}
    />
  );
}

function GoogleButton({ onError }: { onError: (message: string) => void }) {
  const [loading, setLoading] = useState(false);

  async function signInWithGoogle() {
    setLoading(true);
    // Opens Google in a browser sheet; the server redirects back via walletwiz://.
    const { error } = await authClient.signIn.social({ provider: 'google', callbackURL: '/' });
    setLoading(false);
    if (error) {
      onError(error.message ?? 'Google sign-in failed.');
    }
  }

  return (
    <Button
      variant="outline"
      className="h-[50px] bg-card"
      disabled={loading}
      onPress={signInWithGoogle}
    >
      <GoogleLogo />
      <Text className="text-[17px] font-semibold">Continue with Google</Text>
    </Button>
  );
}
