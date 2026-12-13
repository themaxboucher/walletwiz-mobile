import { useQuery } from '@tanstack/react-query';
import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { type Href, router } from 'expo-router';
import { useEffect } from 'react';
import { AppState, Linking } from 'react-native';

import { queryClient, trpcClient } from './trpc';

/** False in builds for a free Apple account (see app.config.ts), which can't receive any. */
export const canNotify = Constants.expoConfig?.extra?.pushNotifications !== false;

/** True while signed in on a phone the server can't send notifications to yet. */
let needsRegistering = false;

// How a notification behaves when it arrives while the app is open.
Notifications.setNotificationHandler({
  handleNotification: async ({ request }) => {
    const isShown = !request.content.data?.hideWhileOpen;
    return {
      shouldShowBanner: isShown,
      shouldShowList: isShown,
      shouldPlaySound: false,
      shouldSetBadge: false,
    };
  },
});

/** Call when someone signs in. Registers this phone, now or once it's allowed to. */
export function startNotifications() {
  if (!canNotify) {
    return () => {};
  }
  needsRegistering = true;
  registerPhone();

  const appState = AppState.addEventListener('change', (state) => {
    if (state === 'active') {
      registerPhone(); // Notifications may have just been turned on in iOS Settings.
    }
  });
  // It's about something that changed on the server, such as a partner's new expense.
  const received = Notifications.addNotificationReceivedListener(() => {
    queryClient.invalidateQueries();
  });

  return () => {
    needsRegistering = false;
    appState.remove();
    received.remove();
  };
}

/** Opens the screen a notification is about when you tap it. */
export function useTappedNotification(isSignedIn: boolean) {
  const tapped = Notifications.useLastNotificationResponse();
  useEffect(() => {
    const url = tapped?.notification.request.content.data?.url;
    if (isSignedIn && typeof url === 'string') {
      Notifications.clearLastNotificationResponse();
      queryClient.invalidateQueries();
      // Home is under any open sheet. The other screens open on top.
      if (url === '/' && router.canDismiss()) {
        router.dismissAll();
      }
      // With Home under it, also if the tap is what started the app.
      router.navigate(url as Href, { withAnchor: true });
    }
  }, [tapped, isSignedIn]);
}

/**
 * Shows the system's permission question if it was never answered. iOS asks only once,
 * so call this when there's something to be notified about, not at the first launch.
 */
export async function askForNotifications() {
  if (!canNotify) {
    return;
  }
  const { status } = await Notifications.getPermissionsAsync();
  if (status === 'undetermined') {
    await Notifications.requestPermissionsAsync({ ios: { allowAlert: true, allowSound: true } });
    queryClient.invalidateQueries({ queryKey: PERMISSION_KEY });
    registerPhone();
  }
}

const PERMISSION_KEY = ['notification-permission'];

/** Whether notifications are on, and a way to change that. */
export function useNotificationSetting() {
  const permission = useQuery({
    queryKey: PERMISSION_KEY,
    queryFn: () => Notifications.getPermissionsAsync(),
    staleTime: 0, // Check again when you come back from iOS Settings.
  });
  return {
    isOn: permission.data?.granted,
    change: () =>
      permission.data?.status === 'undetermined' ? askForNotifications() : Linking.openSettings(),
  };
}

async function registerPhone() {
  // Set by `eas init`. Without it, as in Expo Go, there's nowhere to send them.
  const projectId = Constants.expoConfig?.extra?.eas?.projectId;
  if (!needsRegistering || !projectId) {
    return;
  }
  try {
    const { granted } = await Notifications.getPermissionsAsync();
    if (granted) {
      const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId });
      await trpcClient.user.setPushToken.mutate({ token });
      needsRegistering = false;
    }
  } catch (error) {
    console.log('This phone isn’t registered for notifications yet:', error);
  }
}
