import { useMutation, useQuery } from '@tanstack/react-query';
import type { RouterOutputs } from '@walletwiz/api';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';

import { ErrorBox, LoadingOrError } from '@/components/feedback';
import { AmountDisplay, Keypad } from '@/components/keypad';
import { ModalScreen } from '@/components/modal-screen';
import { PrimaryButton } from '@/components/primary-button';
import { Text } from '@/components/ui/text';
import { centsToEntry, entryToCents } from '@/lib/amount-entry';
import { today } from '@/lib/dates';
import { errorMessage } from '@/lib/errors';
import { firstName, formatMoney } from '@/lib/format';
import { useTRPC } from '@/lib/trpc';
import { useCurrency } from '@/lib/use-currency';

type Household = NonNullable<RouterOutputs['household']['current']>;

export default function SettleUpScreen() {
  const trpc = useTRPC();
  const household = useQuery(trpc.household.current.queryOptions());
  // Kept from when the screen opened, so it doesn't change to $0 as it closes.
  const [opened, setOpened] = useState<Household>();
  if (!opened && household.data) {
    setOpened(household.data);
  }

  return (
    <ModalScreen title="Settle up">
      {opened ? <SettleUpForm household={opened} /> : <LoadingOrError queries={[household]} />}
    </ModalScreen>
  );
}

function SettleUpForm({ household }: { household: Household }) {
  const currency = useCurrency();
  const trpc = useTRPC();
  const partner = firstName(household.partnerName);
  const owedCents = Math.abs(household.balanceCents);
  const paidByYou = household.balanceCents < 0;
  const [entry, setEntry] = useState(centsToEntry(owedCents));
  const amountCents = entryToCents(entry);

  const settleUp = useMutation(
    trpc.household.settleUp.mutationOptions({
      onSuccess: () => {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        router.back();
      },
    }),
  );

  return (
    <View className="flex-1 px-5">
      {/* Scrolls instead of running under the keypad on small phones with large text. */}
      <ScrollView
        className="flex-1"
        contentContainerClassName="flex-grow justify-center gap-3 py-3"
        alwaysBounceVertical={false}
      >
        <Text className="text-center text-lg font-semibold">
          {paidByYou ? `You paid ${partner}` : `${partner} paid you`}
        </Text>
        <AmountDisplay entry={entry} />
        <Text className="text-center leading-6 text-muted-foreground">
          {amountCents < owedCents
            ? `${formatMoney(owedCents - amountCents, currency)} will still be owed.`
            : 'This only records the payment. Send the money the way you usually do.'}
        </Text>
      </ScrollView>
      <View className="gap-3">
        {settleUp.error ? <ErrorBox message={errorMessage(settleUp.error)} /> : null}
        <Keypad entry={entry} onChange={setEntry} />
        <PrimaryButton
          label={settleLabel(amountCents, owedCents, currency)}
          loading={settleUp.isPending || settleUp.isSuccess}
          disabled={amountCents === 0 || amountCents > owedCents}
          onPress={() => settleUp.mutate({ paidByYou, amountCents, date: today() })}
        />
      </View>
    </View>
  );
}

function settleLabel(amountCents: number, owedCents: number, currency: string) {
  if (amountCents === 0) return 'Enter an amount';
  if (amountCents > owedCents) return `Only ${formatMoney(owedCents, currency)} is owed`;
  return 'Record payment';
}
