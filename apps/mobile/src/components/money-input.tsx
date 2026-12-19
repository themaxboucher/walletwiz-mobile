import { type ComponentProps, useState } from 'react';
import { TextInput, type TextInputProps } from 'react-native';

import { editEntry, entryToCents, formatEntry } from '@/lib/amount-entry';
import { formatMoney } from '@/lib/format';
import { cn } from '@/lib/utils';
import { useCurrency } from '@/lib/use-currency';

/** Text field for an amount. `cents` is only the starting value. */
export function MoneyInput({
  cents,
  label,
  className,
  onChange,
  ...props
}: {
  cents: number;
  label: string;
  className?: string;
  onChange: (cents: number) => void;
} & Pick<TextInputProps, 'autoFocus' | 'maxFontSizeMultiplier'>) {
  const currency = useCurrency();
  const [entry, setEntry] = useState(withDecimals(cents));

  return (
    <TextInput
      {...props}
      className={cn('font-sans selection:text-primary', className)}
      accessibilityLabel={label}
      keyboardType="decimal-pad"
      // Number pads have no return key, so iOS puts a Done button above them.
      returnKeyType="done"
      selectTextOnFocus
      value={entry ? formatEntry(entry, currency) : ''}
      placeholder={formatMoney(0, currency)}
      onChangeText={(text) => {
        const edited = editEntry(text, entry);
        setEntry(edited);
        onChange(entryToCents(edited));
      }}
      onBlur={() => setEntry(withDecimals(entryToCents(entry)))}
    />
  );
}

/** The big amount at the top of a form. Keep `cents` up to date, since it sets the size. */
export function AmountInput(props: Omit<ComponentProps<typeof MoneyInput>, 'className'>) {
  // Text fields can't shrink their text to fit.
  const isLong = props.cents >= 10_000_00;
  return (
    <MoneyInput
      {...props}
      maxFontSizeMultiplier={1}
      className={cn(
        'h-20 self-stretch text-center font-bold tracking-tight text-foreground placeholder:text-muted-foreground/50',
        isLong ? 'text-[44px] leading-[52px]' : 'text-6xl leading-[68px]',
      )}
    />
  );
}

function withDecimals(cents: number) {
  return cents === 0 ? '' : (cents / 100).toFixed(2);
}
