import { View } from 'react-native';

import { ShrinkToFit } from '@/components/shrink-to-fit';
import { Text } from '@/components/ui/text';
import { formatMoney } from '@/lib/format';
import { useCurrency } from '@/lib/use-currency';

/** The currency symbol is smaller than the digits, and level with their top. */
export const BIG_AMOUNT = {
  '5xl': {
    number: 'text-5xl font-bold tracking-tight',
    symbol: '-mt-[1.5px] mr-0.5 text-[27px] font-bold leading-8',
  },
  '6xl': {
    number: 'text-6xl font-bold leading-[68px] tracking-tight',
    symbol: 'mr-0.5 mt-1.5 text-[34px] font-bold leading-10',
  },
};

/** The amount that a card or screen is about. */
export function BigAmount({
  cents,
  size = '5xl',
  align = 'left',
}: {
  cents: number;
  size?: keyof typeof BIG_AMOUNT;
  align?: 'left' | 'center';
}) {
  const currency = useCurrency();
  const text = formatMoney(cents, currency);
  const { symbol, number } = splitSymbol(text);
  return (
    <ShrinkToFit align={align}>
      <View accessible accessibilityRole="text" aria-label={text} className="flex-row">
        <Text className={BIG_AMOUNT[size].symbol}>{symbol}</Text>
        <Text className={BIG_AMOUNT[size].number}>{number}</Text>
      </View>
    </ShrinkToFit>
  );
}

/** "$1,234.50" → "$" and "1,234.50" */
export function splitSymbol(text: string) {
  const start = text.search(/\d/);
  return { symbol: text.slice(0, start), number: text.slice(start) };
}
