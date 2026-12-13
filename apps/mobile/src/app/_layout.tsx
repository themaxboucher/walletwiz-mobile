import '@/global.css';

import { PortalHost } from '@rn-primitives/portal';
import { Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { authClient } from '@/lib/auth-client';
import { startNotifications, useTappedNotification } from '@/lib/notifications';
import { startReceiptQueue } from '@/lib/receipt-queue';
import { NAV_THEME } from '@/lib/theme';
import { ApiProvider } from '@/lib/trpc';
import { useThemeColors } from '@/lib/use-theme-colors';

export { ErrorBoundary } from 'expo-router';

// Puts Home under a screen that a notification or invite link opens the app on, so
// there's something to go back to.
export const unstable_settings = { anchor: '(tabs)' };

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const { scheme, colors } = useThemeColors();
  const { data: session, isPending } = authClient.useSession();

  useEffect(() => {
    if (!isPending) {
      SplashScreen.hideAsync();
    }
  }, [isPending]);

  const userId = session?.user.id;
  useEffect(() => (userId ? startReceiptQueue(userId) : undefined), [userId]);
  useEffect(() => (userId ? startNotifications() : undefined), [userId]);
  useTappedNotification(!!userId);

  if (isPending) {
    return null;
  }

  const isSignedIn = !!userId;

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
              <Stack.Screen name="household" options={{ ...pushed, title: 'Household' }} />
              <Stack.Screen name="add" options={{ presentation: 'modal' }} />
              <Stack.Screen name="expense/[id]" options={{ presentation: 'modal' }} />
              <Stack.Screen name="scan" options={{ presentation: 'modal' }} />
              <Stack.Screen
                name="receipt/[id]"
                // Scrolling back up a long receipt shouldn't swipe it away with your edits.
                options={{ presentation: 'modal', gestureEnabled: false }}
              />
              <Stack.Screen name="budget-edit" options={{ presentation: 'modal' }} />
              <Stack.Screen name="category-edit" options={{ presentation: 'modal' }} />
              <Stack.Screen name="join" options={{ presentation: 'modal' }} />
              <Stack.Screen name="settle-up" options={{ presentation: 'modal' }} />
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
