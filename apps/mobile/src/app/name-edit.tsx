import { useMutation, useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';

import { ErrorBox, LoadingOrError } from '@/components/feedback';
import { InitialsBadge } from '@/components/initials-badge';
import { ModalScreen } from '@/components/modal-screen';
import { PrimaryButton } from '@/components/primary-button';
import { Input } from '@/components/ui/input';
import { errorMessage } from '@/lib/errors';
import { haptics } from '@/lib/haptics';
import { useTRPC } from '@/lib/trpc';

/** Changes your own name. */
export default function EditNameScreen() {
  const trpc = useTRPC();
  const me = useQuery(trpc.user.me.queryOptions());
  return (
    <ModalScreen title="Edit name">
      {me.data ? <NameForm savedName={me.data.name} /> : <LoadingOrError queries={[me]} />}
    </ModalScreen>
  );
}

function NameForm({ savedName }: { savedName: string }) {
  const trpc = useTRPC();
  const [name, setName] = useState(savedName);
  const hasName = name.trim() !== '';

  const update = useMutation(
    trpc.user.setName.mutationOptions({
      onSuccess: () => {
        haptics.success();
        router.back();
      },
    }),
  );
  const busy = update.isPending || update.isSuccess;
  const save = () => update.mutate({ name });

  return (
    <ScrollView
      contentContainerClassName="gap-6 px-5 pb-6 pt-4"
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
    >
      <View className="items-center">
        <InitialsBadge name={name} large />
      </View>
      <Input
        className="h-12 rounded-xl bg-card"
        value={name}
        onChangeText={setName}
        placeholder="Your name"
        accessibilityLabel="Your name"
        autoCapitalize="words"
        autoComplete="name"
        autoCorrect={false}
        textContentType="name"
        autoFocus
        maxLength={60}
        returnKeyType="done"
        onSubmitEditing={() => {
          if (hasName && !busy) save();
        }}
      />
      {update.error ? <ErrorBox message={errorMessage(update.error)} /> : null}
      <PrimaryButton
        label={hasName ? 'Save' : 'Enter your name'}
        loading={busy}
        disabled={!hasName}
        silent
        onPress={save}
      />
    </ScrollView>
  );
}
