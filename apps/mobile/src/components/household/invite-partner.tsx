import { GroupFilled, ShareForwardFilled } from '@mingcute/react-native/core-filled';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { RouterOutputs } from '@walletwiz/api';
import * as Linking from 'expo-linking';
import { router } from 'expo-router';
import { Share, View } from 'react-native';

import { EmptyState } from '@/components/empty-state';
import { ErrorBox, LoadingOrError } from '@/components/feedback';
import { PrimaryButton } from '@/components/primary-button';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { shortDate, toDateString } from '@/lib/dates';
import { errorMessage } from '@/lib/errors';
import { formatInviteCode } from '@/lib/household';
import { useTRPC } from '@/lib/trpc';

type Invite = NonNullable<RouterOutputs['household']['invite']>;

/** Household page before you're linked with anyone. */
export function InvitePartner() {
  const trpc = useTRPC();
  const invite = useQuery(trpc.household.invite.queryOptions());
  const queryClient = useQueryClient();
  const createInvite = useMutation(
    trpc.household.createInvite.mutationOptions({
      onSuccess: (created) => queryClient.setQueryData(trpc.household.invite.queryKey(), created),
    }),
  );
  // Notices when your partner uses the code, so this page turns into your household.
  useQuery(
    trpc.household.current.queryOptions(undefined, {
      enabled: !!invite.data,
      refetchInterval: 5000,
    }),
  );

  return (
    <>
      <EmptyState
        icon={GroupFilled}
        title="Split groceries with your partner"
        description="Link your accounts to see shared expenses, split them, and keep track of who owes whom. Everything else stays private."
      />
      {createInvite.error ? <ErrorBox message={errorMessage(createInvite.error)} /> : null}
      {invite.data === undefined ? (
        <LoadingOrError queries={[invite]} />
      ) : invite.data ? (
        <InviteCard
          invite={invite.data}
          renewing={createInvite.isPending}
          onRenew={() => createInvite.mutate()}
        />
      ) : (
        <PrimaryButton
          label="Invite your partner"
          loading={createInvite.isPending}
          onPress={() => createInvite.mutate()}
        />
      )}
      <Button variant="ghost" onPress={() => router.push('/join')}>
        <Text className="font-semibold text-primary">I have a code</Text>
      </Button>
    </>
  );
}

function InviteCard({
  invite,
  renewing,
  onRenew,
}: {
  invite: Invite;
  renewing: boolean;
  onRenew: () => void;
}) {
  return (
    <View className="items-center gap-4 rounded-2xl bg-card p-5">
      <View className="items-center gap-1">
        <Text className="text-sm text-muted-foreground">Your invite code</Text>
        <Text
          selectable
          numberOfLines={1}
          adjustsFontSizeToFit
          className="text-4xl font-bold tracking-widest"
        >
          {formatInviteCode(invite.code)}
        </Text>
        <Text className="text-sm text-muted-foreground">
          {`Works once, until ${shortDate(toDateString(invite.expiresAt))}`}
        </Text>
      </View>
      <Button className="h-12 self-stretch rounded-xl" onPress={() => shareInvite(invite.code)}>
        <Icon as={ShareForwardFilled} size={18} className="text-primary-foreground" />
        <Text className="font-semibold">Send to your partner</Text>
      </Button>
      <Button variant="ghost" disabled={renewing} onPress={onRenew}>
        <Text className="font-semibold text-muted-foreground">Make a new code</Text>
      </Button>
    </View>
  );
}

function shareInvite(code: string) {
  const link = Linking.createURL('/join', { queryParams: { code } });
  Share.share({
    message: `Let’s split our groceries on WalletWiz. In the app, go to Settings, Household, “I have a code”, and enter ${formatInviteCode(code)}. Or open ${link}`,
  });
}
