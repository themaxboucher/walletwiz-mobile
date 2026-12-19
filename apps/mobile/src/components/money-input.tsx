import { type ComponentRef, type ReactNode, useRef, useState } from 'react';
import { TextInput, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { AMOUNT_MOTION_MS, AnimatedAmount } from '@/components/animated-amount';
import { BIG_AMOUNT } from '@/components/big-amount';
import { ShrinkToFit } from '@/components/shrink-to-fit';
import { Pressable } from '@/components/ui/pressable';
import { editEntry, entryToCents, formatEntry } from '@/lib/amount-entry';
import { useCurrency } from '@/lib/use-currency';
import { cn } from '@/lib/utils';

interface FieldProps {
  /** Only the starting value. */
  cents: number;
  label: string;
  autoFocus?: boolean;
  onChange: (cents: number) => void;
}

/** Field for an amount in a row or a box. */
export function MoneyInput({
  className,
  textClassName,
  ...props
}: FieldProps & { className?: string; textClassName?: string }) {
  return (
    <AmountField {...props} className={className}>
      {(text, isReplaceable) => (
        <AnimatedAmount
          text={text}
          distance={10}
          className={cn('leading-5', textClassName, isReplaceable && 'text-muted-foreground')}
        />
      )}
    </AmountField>
  );
}

/** The big amount at the top of a form. */
export function AmountInput(props: FieldProps) {
  return (
    <AmountField {...props} className="h-20 justify-center self-stretch">
      {(text, isReplaceable) => {
        const color = isReplaceable && 'text-muted-foreground/50';
        return (
          <ShrinkToFit transitionMs={AMOUNT_MOTION_MS}>
            <AnimatedAmount
              text={text}
              distance={32}
              maxFontSizeMultiplier={1}
              className={cn(BIG_AMOUNT['6xl'].number, color)}
              symbolClassName={cn(BIG_AMOUNT['6xl'].symbol, color)}
            />
          </ShrinkToFit>
        );
      }}
    </AmountField>
  );
}

/**
 * Takes the keys of the system's number pad in an invisible text field, and leaves showing
 * the amount to `children`. There's no cursor or selection: keys always go at the end. An
 * amount that's already there when you tap the field is `isReplaceable`: a digit starts
 * over, and delete takes off the last digit.
 */
function AmountField({
  cents,
  label,
  autoFocus,
  className,
  onChange,
  children,
}: FieldProps & {
  className?: string;
  children: (text: string, isReplaceable: boolean) => ReactNode;
}) {
  const currency = useCurrency();
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const [entry, setEntry] = useState(withDecimals(cents));
  // Keys can come in faster than the field renders, so they build on this one.
  const latestEntry = useRef(entry);
  const [isReplaceable, setIsReplaceable] = useState(false);
  const text = formatEntry(entry, currency);

  const shift = useSharedValue(0);
  const shiftStyle = useAnimatedStyle(() => ({ transform: [{ translateX: shift.value }] }));

  function changeEntry(changed: string) {
    latestEntry.current = changed;
    setEntry(changed);
    setIsReplaceable(false);
  }

  function edit(typed: string) {
    const previous = latestEntry.current;
    const edited = editEntry(typed, previous);
    if (edited === previous && typed !== previous) {
      // A key that can't be used, such as a third decimal.
      const steps = [-5, 4, -2, 0].map((x) => withTiming(x, { duration: 50 }));
      shift.value = withSequence(...steps);
    }
    changeEntry(edited);
    onChange(entryToCents(edited));
  }

  return (
    <Pressable
      silent
      accessible={false}
      className={className}
      onPress={() => input.current?.focus()}
    >
      <Animated.View aria-hidden style={shiftStyle}>
        {children(text, entry === '' || isReplaceable)}
      </Animated.View>
      {/* Taps go to the Pressable, so they can't move the cursor. VoiceOver still finds the field. */}
      <View pointerEvents="none" className="absolute inset-0">
        <TextInput
          ref={input}
          autoFocus={autoFocus}
          className="flex-1"
          style={{ color: 'transparent' }}
          caretHidden
          contextMenuHidden
          accessibilityLabel={label}
          accessibilityValue={{ text }}
          keyboardType="decimal-pad"
          // Number pads have no return key, so iOS puts a Done button above them.
          returnKeyType="done"
          // Empty while the amount is replaceable, so that a digit starts over.
          value={isReplaceable ? '' : entry}
          onChangeText={edit}
          onKeyPress={({ nativeEvent }) => {
            if (isReplaceable && nativeEvent.key === 'Backspace') {
              edit(latestEntry.current.slice(0, -1));
            }
          }}
          onFocus={() => setIsReplaceable(latestEntry.current !== '')}
          onBlur={() => changeEntry(withDecimals(entryToCents(latestEntry.current)))}
        />
      </View>
    </Pressable>
  );
}

function withDecimals(cents: number) {
  return cents === 0 ? '' : (cents / 100).toFixed(2);
}
