import type { ComponentProps } from 'react';
import { Pressable as NativePressable } from 'react-native';

import { haptics } from '@/lib/haptics';

/** React Native's Pressable with a faint tick, for rows, links and choices. */
export function Pressable({
  silent = false,
  onPress,
  ...props
}: ComponentProps<typeof NativePressable> & {
  /** For a press that leads straight to another haptic. */
  silent?: boolean;
}) {
  return (
    <NativePressable
      {...props}
      onPress={(event) => {
        if (!silent) haptics.tick();
        onPress?.(event);
      }}
    />
  );
}
