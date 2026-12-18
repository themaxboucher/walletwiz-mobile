import { useMutation } from '@tanstack/react-query';
import { INVITE_CODE_LENGTH, normalizeInviteCode } from '@walletwiz/validators';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView } from 'react-native';

import { ErrorBox } from '@/components/feedback';
import { ModalScreen } from '@/components/modal-screen';
import { PrimaryButton } from '@/components/primary-button';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { today } from '@/lib/dates';
import { errorMessage } from '@/lib/errors';
import { useTRPC } from '@/lib/trpc';

/** Links you with the person who sent you a code. Invite links open it with `code`. */
export default function JoinHouseholdScreen() {
  const { code } = useLocalSearchParams<{ code?: string }>();
  return (
    <ModalScreen title="Enter a code">
      {/* Starts over if you open another invite link while this is on screen. */}
      <JoinForm key={code} linkCode={code} />
    </ModalScreen>
  );
}

function JoinForm({ linkCode = '' }: { linkCode?: string }) {
  const trpc = useTRPC();
  const [code, setCode] = useState(linkCode);
  const isComplete = normalizeInviteCode(code).length === INVITE_CODE_LENGTH;

  const join = useMutation(
    trpc.household.join.mutationOptions({
      onSuccess: () => {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        router.dismissTo('/household');
      },
    }),
  );
  const submit = () => join.mutate({ code, today: today() });

  return (
    <ScrollView
      contentContainerClassName="gap-5 px-5 pt-6"
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
    >
      <Input
        className="h-16 rounded-2xl bg-card text-center text-2xl font-bold leading-8 tracking-widest"
        value={code}
        onChangeText={setCode}
        placeholder="ABCD-EFGH"
        accessibilityLabel="Invite code"
        autoCapitalize="characters"
        autoCorrect={false}
        autoComplete="off"
        autoFocus={!linkCode}
        maxLength={20}
        returnKeyType="go"
        onSubmitEditing={() => {
          if (isComplete && !join.isPending) submit();
        }}
      />
      <Text className="text-center leading-6 text-muted-foreground">
        New grocery expenses will start out shared and split between you. Everything else stays
        private unless you share it, and so does everything from before today.
      </Text>
      {join.error ? <ErrorBox message={errorMessage(join.error)} /> : null}
      <PrimaryButton
        label={isComplete ? 'Link accounts' : 'Enter the code'}
        loading={join.isPending || join.isSuccess}
        disabled={!isComplete}
        onPress={submit}
      />
    </ScrollView>
  );
}
