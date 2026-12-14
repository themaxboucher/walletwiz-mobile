import {
  BalanceFilled,
  BankCardFilled,
  DownFilled,
  GroupFilled,
  UpFilled,
  WalletFilled,
} from '@mingcute/react-native/core-filled';
import { useQuery } from '@tanstack/react-query';
import type { RouterOutputs } from '@walletwiz/api';
import { evenShareCents, type Split } from '@walletwiz/validators';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { FieldRow, RowDivider, RowIcon } from '@/components/list-row';
import { MoneyInput } from '@/components/money-input';
import { Segments } from '@/components/segments';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { firstName, formatMoney } from '@/lib/format';
import { useTRPC } from '@/lib/trpc';
import { useCurrency } from '@/lib/use-currency';

type Expense = RouterOutputs['transaction']['byId'];

/** State of how an expense is divided. Render it with SplitFields. */
export function useSplit({
  expense,
  categoryId,
  date,
  totalCents,
}: {
  /** The expense being edited. */
  expense?: Expense | null;
  categoryId: string | undefined;
  date: string;
  totalCents: number;
}) {
  const trpc = useTRPC();
  const household = useQuery(trpc.household.current.queryOptions());
  const categories = useQuery(trpc.category.list.queryOptions());

  const [paidByYou, setPaidByYou] = useState(expense?.paidByYou ?? true);
  const [customCents, setCustomCents] = useState(() => customShareCents(expense));

  // The server decides this the same way: only a change of category makes an
  // existing expense shared or private.
  const isShared =
    expense && expense.category.id === categoryId
      ? expense.partnerName !== null
      : !!household.data &&
        date >= household.data.startsOn &&
        !!categories.data?.find(({ id }) => id === categoryId)?.isShared;

  const yourCents = customCents ?? evenShareCents(totalCents, paidByYou);
  const input: Split | null = isShared ? { paidByYou, yourShareCents: customCents } : null;
  return {
    /** What to send to the server. Null while the expense is private. */
    input,
    partner: firstName(household.data?.partnerName ?? expense?.partnerName ?? ''),
    paidByYou,
    setPaidByYou,
    isCustom: customCents !== null,
    setCustomCents,
    yourCents,
    partnerCents: totalCents - yourCents,
    isOverTotal: isShared && yourCents > totalCents,
  };
}

/** A row that says how the expense is split and opens to change it. */
export function SplitFields({
  split,
  onOpened,
}: {
  split: ReturnType<typeof useSplit>;
  /** Called once the opened part is on screen. */
  onOpened?: () => void;
}) {
  const currency = useCurrency();
  const [isOpen, setIsOpen] = useState(false);
  const { partner, paidByYou, isCustom, yourCents, partnerCents } = split;

  const share = isCustom ? `You ${formatMoney(yourCents, currency)}` : '50/50';
  // Closed, "Sam paid" already names them, and both don't fit on a small phone.
  const label = isOpen || paidByYou ? `Split with ${partner}` : 'Split';
  return (
    <>
      <Pressable
        role="button"
        accessibilityState={{ expanded: isOpen }}
        className="active:opacity-60"
        onPress={() => setIsOpen(!isOpen)}
      >
        <FieldRow icon={<RowIcon icon={GroupFilled} />}>
          <Text numberOfLines={1} className="shrink grow">
            {label}
          </Text>
          {isOpen ? null : (
            <Text numberOfLines={1} className="shrink text-muted-foreground">
              {paidByYou ? share : `${partner} paid · ${share}`}
            </Text>
          )}
          <Icon as={isOpen ? UpFilled : DownFilled} size={18} className="text-muted-foreground" />
        </FieldRow>
      </Pressable>
      {isOpen ? (
        <View onLayout={onOpened}>
          <RowDivider />
          <FieldRow icon={<RowIcon icon={BankCardFilled} />}>
            <Text className="flex-1">Paid by</Text>
            <Segments
              options={[
                { label: 'You', value: true },
                { label: partner, value: false },
              ]}
              value={paidByYou}
              onChange={split.setPaidByYou}
            />
          </FieldRow>
          <RowDivider />
          <FieldRow icon={<RowIcon icon={BalanceFilled} />}>
            <Text className="flex-1">Split</Text>
            <Segments
              options={[
                { label: '50/50', value: false },
                { label: 'Custom', value: true },
              ]}
              value={isCustom}
              onChange={(custom) => split.setCustomCents(custom ? yourCents : null)}
            />
          </FieldRow>
          {isCustom ? (
            <>
              <RowDivider />
              <FieldRow icon={<RowIcon icon={WalletFilled} />}>
                <Text className="flex-1">Your share</Text>
                <MoneyInput
                  cents={yourCents}
                  label="Your share"
                  className="h-full min-w-24 text-right text-base font-semibold leading-5 text-foreground placeholder:text-muted-foreground"
                  onChange={(cents) => split.setCustomCents(Math.max(cents, 0))}
                />
              </FieldRow>
            </>
          ) : null}
          <Text className="pb-3 pl-14 pr-4 text-sm text-muted-foreground">
            {split.isOverTotal
              ? 'Your share is more than the total.'
              : `You ${formatMoney(yourCents, currency)} · ${partner} ${formatMoney(partnerCents, currency)}`}
          </Text>
        </View>
      ) : null}
      <RowDivider />
    </>
  );
}

/** Null if the expense is split evenly, so it stays even when the total changes. */
function customShareCents(expense: Expense | null | undefined) {
  if (!expense?.partnerName) {
    return null;
  }
  const { amountCents, totalCents, paidByYou } = expense;
  return amountCents === evenShareCents(totalCents, paidByYou) ? null : amountCents;
}
