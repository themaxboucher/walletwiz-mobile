import Animated, {
  Easing,
  Keyframe,
  LayoutAnimationConfig,
  LinearTransition,
} from 'react-native-reanimated';

import { splitSymbol } from '@/components/big-amount';
import { Text } from '@/components/ui/text';

export const AMOUNT_MOTION_MS = 220;
const EASING = Easing.out(Easing.cubic);
const MOVE = LinearTransition.duration(AMOUNT_MOTION_MS).easing(EASING);

/**
 * An amount like "$1,234.5". Characters rise in and drop out as it changes, and the
 * others slide to their new place.
 */
export function AnimatedAmount({
  text,
  distance,
  className,
  symbolClassName = className,
  maxFontSizeMultiplier,
}: {
  text: string;
  /** How far characters rise and drop. */
  distance: number;
  className: string;
  symbolClassName?: string;
  maxFontSizeMultiplier?: number;
}) {
  const { symbol, number } = splitSymbol(text);
  const low = { opacity: 0, transform: [{ translateY: distance }] };
  const inPlace = { opacity: 1, transform: [{ translateY: 0 }] };
  const rise = new Keyframe({ 0: low, 100: { ...inPlace, easing: EASING } });
  const drop = new Keyframe({ 0: inPlace, 100: { ...low, easing: EASING } });

  return (
    // An amount that's already there when the screen opens doesn't animate.
    <LayoutAnimationConfig skipEntering skipExiting>
      <Animated.View layout={MOVE} style={{ flexDirection: 'row' }}>
        <Animated.View layout={MOVE}>
          <Text className={symbolClassName} maxFontSizeMultiplier={maxFontSizeMultiplier}>
            {symbol}
          </Text>
        </Animated.View>
        {withKeys(number).map(({ key, character }) => (
          <Animated.View
            key={key}
            entering={rise.duration(AMOUNT_MOTION_MS)}
            exiting={drop.duration(AMOUNT_MOTION_MS / 2)}
            layout={MOVE}
          >
            <Text className={className} maxFontSizeMultiplier={maxFontSizeMultiplier}>
              {character}
            </Text>
          </Animated.View>
        ))}
      </Animated.View>
    </LayoutAnimationConfig>
  );
}

/**
 * Gives each character a key that it keeps while others come and go: digits count from
 * the left and commas from the right, as you type at the end.
 */
function withKeys(number: string) {
  let digits = 0;
  let commas = number.split(',').length;
  return [...number].map((character) => {
    if (character === '.') return { key: 'point', character };
    if (character === ',') return { key: `comma ${--commas}`, character };
    return { key: `${digits++}: ${character}`, character };
  });
}
