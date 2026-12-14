import { TextClassContext } from '@/components/ui/text';
import { cn } from '@/lib/utils';
import type { IconProps as MingCuteProps } from '@mingcute/react-native';
import { cssInterop } from 'nativewind';
import * as React from 'react';

/** Any MingCute icon component, e.g. `HomeFilled` from `@mingcute/react-native/core-filled`. */
export type MingCuteIcon = React.ComponentType<MingCuteProps>;

type IconProps = MingCuteProps & {
  as: MingCuteIcon;
};

function IconImpl({ as: IconComponent, ...props }: IconProps) {
  return <IconComponent {...props} />;
}

// MingCute passes `color` to the SVG as a prop, so `text-*` classes have to land there too.
cssInterop(IconImpl, {
  className: {
    target: 'style',
    nativeStyleToProp: {
      height: 'size',
      width: 'size',
      color: 'color',
    },
  },
});

/**
 * Renders a MingCute icon with Nativewind `className` support. Use the filled style.
 *
 * @example
 * ```tsx
 * import { ArrowRightFilled } from '@mingcute/react-native/core-filled';
 *
 * <Icon as={ArrowRightFilled} className="text-red-500" size={16} />
 * ```
 */
function Icon({ as: IconComponent, className, size = 14, ...props }: IconProps) {
  const textClass = React.useContext(TextClassContext);
  return (
    <IconImpl
      as={IconComponent}
      className={cn('text-foreground', textClass, className)}
      size={size}
      {...props}
    />
  );
}

export { Icon };
