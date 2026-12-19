import {
  BalanceFilled,
  BankCardFilled,
  ChartPieFilled,
  DownFilled,
  GroupFilled,
  UpFilled,
  WalletFilled,
} from '@mingcute/react-native/core-filled';
import { useQuery } from '@tanstack/react-query';
import type { RouterOutputs } from '@walletwiz/api';
import { evenShareCents, type Split } from '@walletwiz/validators';
import { useState } from 'react';
import { Keyboard, Switch, View } from 'react-native';

import { FieldRow, RowDivider, RowIcon } from '@/components/list-row';
import { MoneyInput } from '@/components/money-input';
import { Segments } from '@/components/segments';
import { Icon } from '@/components/ui/icon';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import { firstName, formatMoney } from '@/lib/format';
import { useTRPC } from '@/lib/trpc';
import { useCurrency } from '@/lib/use-currency';
import { useThemeColors } from '@/lib/use-theme-colors';

type Expense = RouterOutputs['transaction']['byId'];

/** State of whether an expense is shared, and how it's divided. Render it with SplitFields. */
export function useSplit({
  expense,
  categoryId,
  totalCents,
}: {
  /** The expense being edited. */
  expense?: Expense | null;
  categoryId: string | undefined;
  totalCents: number;
}) {
  const trpc = useTRPC();
  const household = useQuery(trpc.household.current.queryOptions());
  const categories = useQuery(trpc.category.list.queryOptions());

  // A new expense follows its category until you flip the switch yourself.
  const [pickedShared, setPickedShared] = useState(
    expense ? expense.partnerName !== null : undefined,
  );
  const [paidByYou, setPaidByYou] = useState(expense?.paidByYou ?? true);
  const [customCents, setCustomCents] = useState(() => customShareCents(expense));

  const startsShared = !!categories.data?.find(({ id }) => id === categoryId)?.startsShared;
  const isLinked = !!household.data || !!expense?.partnerName;
  const isShared = isLinked && (pickedShared ?? startsShared);

  const yourCents = customCents ?? evenShareCents(totalCents, paidByYou);
  const input: Split | null = isShared ? { paidByYou, yourShareCents: customCents } : null;
  return {
    /** What to send to the server. Null while the expense is private. */
    input,
    /** Without a partner there's nothing to choose. */
    isLinked,
    /** Saving now could make an expense private that should start out shared. */
    isLoading: household.data === undefined && pickedShared === undefined && startsShared,
    isShared,
    setIsShared: setPickedShared,
    /** Why it can't be made private, or null if it can. */
    lock: isShared ? findLock(expense, paidByYou) : null,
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

/** The server has the same rule: only whoever paid can make an expense private. */
function findLock(expense: Expense | null | undefined, paidByYou: boolean) {
  if (expense && !expense.paidByYou) return 'saved';
  return paidByYou ? null : 'draft';
}

/** A switch to share the expense and, while it's on, a row that opens to change the split. */
export function SplitFields({ split }: { split: ReturnType<typeof useSplit> }) {
  const { colors } = useThemeColors();
  const { partner, isShared, lock } = split;
  return (
    <>
      <FieldRow icon={<RowIcon icon={GroupFilled} />}>
        <Text numberOfLines={1} className="flex-1">
          {`Share with ${partner}`}
        </Text>
        <Switch
          className="self-center"
          accessibilityLabel={`Share with ${partner}`}
          trackColor={{ true: colors.primary }}
          disabled={lock !== null}
          value={isShared}
          onValueChange={split.setIsShared}
        />
      </FieldRow>
      {lock ? (
        <Text className="pb-3 pl-14 pr-4 text-sm text-muted-foreground">
          {lock === 'saved'
            ? `${partner} paid, so only they can make it private.`
            : `${partner} paid, so it has to be shared.`}
        </Text>
      ) : null}
      <RowDivider />
      {isShared ? <SplitRows split={split} /> : null}
    </>
  );
}

function SplitRows({ split }: { split: ReturnType<typeof useSplit> }) {
  const currency = useCurrency();
  const [isOpen, setIsOpen] = useState(false);
  const { partner, paidByYou, isCustom, yourCents, partnerCents } = split;

  const share = isCustom ? `You ${formatMoney(yourCents, currency)}` : '50/50';
  return (
    <>
      <Pressable
        role="button"
        accessibilityState={{ expanded: isOpen }}
        className="active:opacity-60"
        onPress={() => {
          Keyboard.dismiss(); // It would cover what opens.
          setIsOpen(!isOpen);
        }}
      >
        <FieldRow icon={<RowIcon icon={ChartPieFilled} />}>
          <Text className="grow">Split</Text>
          {isOpen ? null : (
            <Text numberOfLines={1} className="shrink text-muted-foreground">
              {paidByYou ? share : `${partner} paid · ${share}`}
            </Text>
          )}
          <Icon as={isOpen ? UpFilled : DownFilled} size={18} className="text-muted-foreground" />
        </FieldRow>
      </Pressable>
      {isOpen ? (
        <View>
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
            <Text className="flex-1">Shares</Text>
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
