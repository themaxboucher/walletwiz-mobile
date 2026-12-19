import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { useAppearance } from '@/lib/appearance';
import { useThemeColors } from '@/lib/use-theme-colors';

const VIEW_BOX = { x: 24, y: 23, width: 328, height: 275 };

/** The logo's own greens, a little brighter than the app's. */
const GREEN = { back: '#1DC97B', front: '#0AC272' };

/** WalletWiz logo mark in the primary color, same artwork as `assets/walletwiz-logo.svg`. */
export function LogoMark({ size = 56, className }: { size?: number; className?: string }) {
  const { primaryColor } = useAppearance();
  const { colors } = useThemeColors();
  const { back, front } =
    primaryColor === 'green' ? GREEN : { back: colors.primary, front: colors.primary };

  return (
    <View className={className} accessibilityRole="image" accessibilityLabel="WalletWiz logo">
      <Svg
        width={size}
        height={(size * VIEW_BOX.height) / VIEW_BOX.width}
        viewBox={`${VIEW_BOX.x} ${VIEW_BOX.y} ${VIEW_BOX.width} ${VIEW_BOX.height}`}
      >
        <Path
          d="M139.607 107.95C124.12 123.122 120.871 146.855 131.71 165.631L169.086 230.374L137.52 285.026C128.983 299.804 107.845 300.014 98.9443 285.68L98.5303 284.986L28.001 162.302C21.6217 151.204 25.7733 137.028 37.1309 131.124L205.052 43.8408L139.607 107.95ZM254.562 30.3506C262.122 23.3591 273.045 22.6391 281.294 27.5127C282.126 31.2912 281.606 35.2927 279.74 38.7822L279.479 39.2529L183.523 205.379L153.361 153.132C148.227 144.238 149.766 132.996 157.102 125.81L254.081 30.8096L254.562 30.3506ZM4.31641 170.863L4.5791 171.427C4.40105 171.052 4.22794 170.676 4.06055 170.299V170.298C4.14431 170.487 4.22997 170.675 4.31641 170.863ZM0.274414 156.24C0.235585 155.882 0.199542 155.524 0.168945 155.166V155.165C0.199567 155.523 0.235515 155.882 0.274414 156.24Z"
          fill={back}
          fillOpacity={0.4}
        />
        <Path
          d="M254.562 30.3506C264.773 20.9067 281.124 22.9026 288.728 34.6758L346.814 124.617C351.266 131.509 351.602 140.258 347.745 147.452L347.358 148.144L268.036 284.407C259.34 299.345 237.746 299.307 229.104 284.337L153.361 153.132C148.227 144.238 149.766 132.996 157.102 125.81L254.081 30.8096L254.562 30.3506Z"
          fill={front}
        />
      </Svg>
    </View>
  );
}
