import { PicFilled } from '@mingcute/react-native/core-filled';
import { useMutation, useQuery } from '@tanstack/react-query';
import type { RouterOutputs } from '@walletwiz/api';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Keyboard, ScrollView, View } from 'react-native';

import { ErrorBox, LoadingOrError } from '@/components/feedback';
import { ListRow, RowIcon } from '@/components/list-row';
import { MerchantLogo } from '@/components/merchant-logo';
import { MerchantPicker } from '@/components/merchant-picker';
import { ModalScreen } from '@/components/modal-screen';
import { PrimaryButton } from '@/components/primary-button';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { canSearchBrands } from '@/lib/brandfetch';
import { errorMessage } from '@/lib/errors';
import { haptics } from '@/lib/haptics';
import { useTRPC } from '@/lib/trpc';

/** Changes the name and logo of the merchant `id`. */
export default function EditMerchantScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const trpc = useTRPC();
  const merchants = useQuery(trpc.merchant.own.queryOptions());
  const merchant = merchants.data?.find((own) => own.id === id);

  return (
    <ModalScreen title="Edit merchant">
      {merchant ? <MerchantForm merchant={merchant} /> : <LoadingOrError queries={[merchants]} />}
    </ModalScreen>
  );
}

function MerchantForm({ merchant }: { merchant: RouterOutputs['merchant']['own'][number] }) {
  const trpc = useTRPC();
  const [name, setName] = useState(merchant.name);
  const [domain, setDomain] = useState(merchant.domain);
  const [picking, setPicking] = useState(false);
  const hasName = name.trim() !== '';

  const update = useMutation(
    trpc.merchant.update.mutationOptions({
      onSuccess: () => {
        haptics.success();
        router.back();
      },
    }),
  );

  return (
    <View className="flex-1">
      <ScrollView
        contentContainerClassName="gap-6 px-5 pb-6 pt-4"
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        <View className="items-center">
          <MerchantLogo domain={domain} size={72} />
        </View>

        <Input
          className="h-12 rounded-xl bg-card"
          value={name}
          onChangeText={setName}
          placeholder="Merchant name"
          accessibilityLabel="Merchant name"
          autoCapitalize="words"
          autoCorrect={false}
          maxLength={60}
          returnKeyType="done"
        />

        {canSearchBrands ? (
          <View className="rounded-2xl bg-card">
            <ListRow
              leading={<RowIcon icon={PicFilled} />}
              label={domain ? 'Change logo' : 'Choose a logo'}
              value={domain ?? undefined}
              onPress={() => {
                Keyboard.dismiss();
                setPicking(true);
              }}
            />
          </View>
        ) : null}

        {domain ? (
          <Button variant="ghost" onPress={() => setDomain(null)}>
            <Text className="font-semibold text-destructive">Remove logo</Text>
          </Button>
        ) : null}
      </ScrollView>

      <View className="gap-3 px-5 pt-3">
        {update.error ? <ErrorBox message={errorMessage(update.error)} /> : null}
        <PrimaryButton
          label={hasName ? 'Save' : 'Enter a name'}
          loading={update.isPending || update.isSuccess}
          disabled={!hasName}
          silent
          onPress={() => update.mutate({ id: merchant.id, name, domain })}
        />
      </View>

      <MerchantPicker
        visible={picking}
        title="Choose a logo"
        initialSearch={name}
        // The name stays as it is. Only the logo comes from the brand.
        onPick={(brand) => {
          setDomain(brand.domain);
          setPicking(false);
        }}
        onClose={() => setPicking(false)}
      />
    </View>
  );
}
