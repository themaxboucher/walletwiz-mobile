import { type ReactNode, useState } from 'react';
import { View } from 'react-native';
import Animated from 'react-native-reanimated';

import { cn } from '@/lib/utils';

/** Scales its content down when it's wider than the space there is. */
export function ShrinkToFit({
  align = 'center',
  transitionMs = 0,
  children,
}: {
  align?: 'left' | 'center';
  transitionMs?: number;
  children: ReactNode;
}) {
  const [width, setWidth] = useState(0);
  const [contentWidth, setContentWidth] = useState(0);
  const scale = width > 0 && contentWidth > width ? width / contentWidth : 1;
  const alignItems = align === 'left' ? 'flex-start' : 'center';
  return (
    <View
      className={cn('self-stretch', align === 'left' ? 'items-start' : 'items-center')}
      onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}
    >
      <Animated.View
        // Wider than any content, or it would be squeezed instead of measured.
        style={{
          width: 2000,
          alignItems,
          transformOrigin: align,
          transform: [{ scale }],
          transitionProperty: 'transform',
          transitionDuration: transitionMs,
          transitionTimingFunction: 'ease-out',
        }}
      >
        <View onLayout={({ nativeEvent }) => setContentWidth(nativeEvent.layout.width)}>
          {children}
        </View>
      </Animated.View>
    </View>
  );
}
