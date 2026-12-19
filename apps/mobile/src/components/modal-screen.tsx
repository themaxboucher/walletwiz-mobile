import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Platform, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon, type MingCuteIcon } from '@/components/ui/icon';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';

/** Page of a sheet: Cancel, a title and the body. */
export function ModalScreen({
  title,
  closeLabel = 'Cancel',
  onClose = router.back,
  action,
  children,
}: {
  title: string;
  closeLabel?: string;
  /** Only for a sheet that isn't a route. */
  onClose?: () => void;
  /** Link on the right of the title. */
  action?: { label: string; icon: MingCuteIcon; onPress: () => void };
  children: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  return (
    <View
      className="flex-1 bg-background"
      style={{
        // iOS shows modals as a sheet below the status bar; Android fills the screen.
        paddingTop: Platform.OS === 'ios' ? 12 : insets.top + 12,
        paddingBottom: Math.max(insets.bottom, 16),
      }}
    >
      <View className="h-11 flex-row items-center px-5">
        <Pressable role="button" hitSlop={12} className="w-20" onPress={() => onClose()}>
          <Text className="text-[17px] text-primary">{closeLabel}</Text>
        </Pressable>
        <Text numberOfLines={1} className="flex-1 text-center text-[17px] font-semibold">
          {title}
        </Text>
        <View className="w-20 items-end">
          {action ? (
            <Pressable
              role="button"
              hitSlop={12}
              className="flex-row items-center gap-1.5 active:opacity-60"
              onPress={action.onPress}
            >
              <Icon as={action.icon} size={18} className="text-primary" />
              <Text className="text-[17px] font-semibold text-primary">{action.label}</Text>
            </Pressable>
          ) : null}
        </View>
      </View>
      {children}
    </View>
  );
}
