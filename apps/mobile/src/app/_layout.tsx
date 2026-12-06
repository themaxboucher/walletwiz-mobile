import '@/global.css';

import { PortalHost } from '@rn-primitives/portal';
import { Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { authClient } from '@/lib/auth-client';
import { NAV_THEME } from '@/lib/theme';
import { ApiProvider } from '@/lib/trpc';
import { useThemeColors } from '@/lib/use-theme-colors';

export { ErrorBoundary } from 'expo-router';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const { scheme, colors } = useThemeColors();
  const { data: session, isPending } = authClient.useSession();

  useEffect(() => {
    if (!isPending) {
      SplashScreen.hideAsync();
    }
  }, [isPending]);

  if (isPending) {
    return null;
  }

  const isSignedIn = !!session?.user;

  // Screens that slide in from the side with a title and back button.
  const pushed = {
    headerShown: true,
    headerShadowVisible: false,
    headerBackButtonDisplayMode: 'minimal',
    headerStyle: { backgroundColor: colors.background },
    headerTintColor: colors.primary,
    headerTitleStyle: { color: colors.foreground },
  } as const;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemeProvider value={NAV_THEME[scheme]}>
        <ApiProvider>
          <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Protected guard={isSignedIn}>
              <Stack.Screen name="(tabs)" />
              <Stack.Screen name="budgets" options={{ ...pushed, title: 'Budgets' }} />
              <Stack.Screen name="categories" options={{ ...pushed, title: 'Categories' }} />
              <Stack.Screen name="add" options={{ presentation: 'modal' }} />
              <Stack.Screen name="expense/[id]" options={{ presentation: 'modal' }} />
              <Stack.Screen name="budget-edit" options={{ presentation: 'modal' }} />
              <Stack.Screen name="category-edit" options={{ presentation: 'modal' }} />
            </Stack.Protected>
            <Stack.Protected guard={!isSignedIn}>
              <Stack.Screen name="sign-in" />
            </Stack.Protected>
          </Stack>
          <PortalHost />
        </ApiProvider>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}
