import { useState } from 'react';
import { TextInput } from 'react-native';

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
}: {
  cents: number;
  label: string;
  className?: string;
  onChange: (cents: number) => void;
}) {
  const currency = useCurrency();
  const [entry, setEntry] = useState(withDecimals(cents));

  return (
    <TextInput
      className={cn('font-sans', className)}
      accessibilityLabel={label}
      keyboardType="decimal-pad"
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

function withDecimals(cents: number) {
  return cents === 0 ? '' : (cents / 100).toFixed(2);
}
