import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { RouterOutputs } from '@walletwiz/api';
import { Fragment, useEffect, useState } from 'react';
import { Alert, Switch, View } from 'react-native';

import { BalanceCard } from '@/components/balance-card';
import { CategoryBadge } from '@/components/category-badge';
import { ErrorBox, LoadingOrError } from '@/components/feedback';
import { ShowMoreRow } from '@/components/list-row';
import { SectionTitle } from '@/components/screen';
import { Button } from '@/components/ui/button';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import { confirmRemoval } from '@/lib/confirm';
import { fullDate } from '@/lib/dates';
import { errorMessage } from '@/lib/errors';
import { firstName, formatMoney } from '@/lib/format';
import { haptics } from '@/lib/haptics';
import { askForNotifications } from '@/lib/notifications';
import { useTRPC } from '@/lib/trpc';
import { useCurrency } from '@/lib/use-currency';
import { useThemeColors } from '@/lib/use-theme-colors';

type Household = NonNullable<RouterOutputs['household']['current']>;

/** Payments shown before "Show more". */
const LATEST_PAYMENTS = 5;

export function LinkedHousehold({ household }: { household: Household }) {
  // To hear when your partner adds an expense.
  useEffect(() => {
    askForNotifications();
  }, []);

  const partner = firstName(household.partnerName);
  return (
    <>
      <BalanceCard household={household} />
      <Payments partner={partner} />
      <SharedByDefault partner={partner} />
      <Unlink household={household} partner={partner} />
    </>
  );
}

/** Which categories your new expenses start out shared in. Your partner has their own. */
function SharedByDefault({ partner }: { partner: string }) {
  const { colors } = useThemeColors();
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const categories = useQuery(trpc.category.list.queryOptions());
  const setShared = useMutation(
    trpc.household.setShared.mutationOptions({
      // Moves the switch right away instead of after the next refresh.
      onMutate: ({ categoryId, shared }) => {
        queryClient.setQueryData(trpc.category.list.queryKey(), (list) =>
          list?.map((category) =>
            category.id === categoryId ? { ...category, startsShared: shared } : category,
          ),
        );
      },
      onError: (error) => {
        queryClient.invalidateQueries();
        Alert.alert('That didn’t work', errorMessage(error));
      },
    }),
  );

  return (
    <View className="gap-3">
      <SectionTitle>Shared by default</SectionTitle>
      {categories.data ? (
        <View className="rounded-2xl bg-card py-1">
          {categories.data.map((category) => (
            <View key={category.id} className="min-h-[52px] flex-row items-center gap-3 px-4">
              <CategoryBadge category={category} size={32} />
              <Text numberOfLines={1} className="flex-1 font-medium">
                {category.name}
              </Text>
              <Switch
                className="self-center"
                accessibilityLabel={`Share ${category.name} by default`}
                trackColor={{ true: colors.primary }}
                value={category.startsShared}
                onValueChange={(shared) => setShared.mutate({ categoryId: category.id, shared })}
              />
            </View>
          ))}
        </View>
      ) : (
        <LoadingOrError queries={[categories]} />
      )}
      <Text className="px-1 text-sm leading-5 text-muted-foreground">
        {`New expenses you add in these categories start out shared with ${partner}. You can change it on each expense. ${partner} has their own settings.`}
      </Text>
    </View>
  );
}

function Payments({ partner }: { partner: string }) {
  const currency = useCurrency();
  const trpc = useTRPC();
  const payments = useQuery(trpc.household.payments.queryOptions());
  const deletePayment = useMutation(
    trpc.household.deletePayment.mutationOptions({ onSuccess: () => haptics.tap() }),
  );
  const [showAll, setShowAll] = useState(false);

  if (!payments.data?.length) {
    return null;
  }
  const shown = showAll ? payments.data : payments.data.slice(0, LATEST_PAYMENTS);
  const hiddenCount = payments.data.length - shown.length;

  function confirmDelete(id: string) {
    confirmRemoval({
      title: 'Delete this payment?',
      message: 'The amount will be owed again.',
      action: 'Delete',
      onConfirm: () => deletePayment.mutate({ id }),
    });
  }

  return (
    <View className="gap-3">
      <SectionTitle>Payments</SectionTitle>
      {deletePayment.error ? <ErrorBox message={errorMessage(deletePayment.error)} /> : null}
      <View className="rounded-2xl bg-card">
        {shown.map(({ id, paidByYou, amountCents, date }, index) => (
          <Fragment key={id}>
            {index > 0 ? <View className="ml-4 h-px bg-border" /> : null}
            <Pressable
              role="button"
              accessibilityHint="Deletes the payment"
              silent
              className="min-h-[60px] flex-row items-center gap-3 px-4 py-2.5 active:opacity-60"
              onPress={() => confirmDelete(id)}
            >
              <View className="flex-1">
                <Text numberOfLines={1} className="font-medium">
                  {paidByYou ? `You paid ${partner}` : `${partner} paid you`}
                </Text>
                <Text className="text-sm text-muted-foreground">{fullDate(date)}</Text>
              </View>
              <Text className="font-semibold" style={{ fontVariant: ['tabular-nums'] }}>
                {formatMoney(amountCents, currency)}
              </Text>
            </Pressable>
          </Fragment>
        ))}
        {hiddenCount > 0 ? (
          <ShowMoreRow count={hiddenCount} onPress={() => setShowAll(true)} />
        ) : null}
      </View>
    </View>
  );
}

function Unlink({ household, partner }: { household: Household; partner: string }) {
  const trpc = useTRPC();
  const unlink = useMutation(
    trpc.household.unlink.mutationOptions({ onSuccess: () => haptics.tap() }),
  );

  function confirmUnlink() {
    if (household.balanceCents !== 0) {
      haptics.warning();
      Alert.alert('Settle up first', `You can unlink once you and ${partner} are even.`);
      return;
    }
    confirmRemoval({
      title: `Unlink from ${partner}?`,
      message:
        'You’ll stop sharing new expenses. You both keep your share of past ones, but can’t change them anymore.',
      action: 'Unlink',
      onConfirm: () => unlink.mutate(),
    });
  }

  return (
    <View className="gap-3">
      {unlink.error ? <ErrorBox message={errorMessage(unlink.error)} /> : null}
      <Text className="text-center text-sm text-muted-foreground">
        {`Linked with ${household.partnerName} since ${fullDate(household.startsOn)}`}
      </Text>
      <Button
        variant="ghost"
        silent
        disabled={unlink.isPending || unlink.isSuccess}
        onPress={confirmUnlink}
      >
        <Text className="font-semibold text-destructive">Unlink</Text>
      </Button>
    </View>
  );
}
