import { useMutation, useQuery } from '@tanstack/react-query';
import type { RouterOutputs } from '@walletwiz/api';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { ErrorBox, LoadingOrError } from '@/components/feedback';
import { LastChange } from '@/components/last-change';
import { ModalScreen } from '@/components/modal-screen';
import { PastExpense } from '@/components/past-expense';
import { PhotoThumbnail } from '@/components/photo-thumbnail';
import { ReceiptForm } from '@/components/receipt-form';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { confirmRemoval } from '@/lib/confirm';
import { errorMessage } from '@/lib/errors';
import { haptics } from '@/lib/haptics';
import { useReceiptPhotos } from '@/lib/receipt-photos';
import { discardQueuedReceipt, type QueuedReceipt, useReceiptQueue } from '@/lib/receipt-queue';
import { useTRPC } from '@/lib/trpc';
import { useThemeColors } from '@/lib/use-theme-colors';

/** One receipt, from waiting for upload to saved as an expense. */
export default function ReceiptScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const queue = useReceiptQueue();
  // Keeps showing a discarded receipt while the sheet closes.
  const [discarded, setDiscarded] = useState<QueuedReceipt>();
  const queued = discarded ?? queue.find((receipt) => receipt.id === id);
  useFinishedHaptic(queued?.status);

  function discard(receipt: QueuedReceipt) {
    setDiscarded(receipt);
    discardQueuedReceipt(receipt.id);
    haptics.tap();
    router.back();
  }

  return (
    <ModalScreen title="Receipt" closeLabel="Close">
      {queued ? (
        <ReceiptProgress
          {...queuedText(queued)}
          photoUris={queued.photoUris}
          busy={queued.status === 'uploading'}
          onDiscard={() => discard(queued)}
        />
      ) : (
        <UploadedReceipt id={id} />
      )}
    </ModalScreen>
  );
}

function queuedText({ status, rejection }: QueuedReceipt) {
  if (status === 'rejected') {
    return { title: 'This one didn’t work', description: rejection ?? '' };
  }
  if (status === 'waiting') {
    return {
      title: 'Waiting for a connection',
      description: 'Your receipt is safe on this phone. It uploads by itself once you’re online.',
    };
  }
  return { title: 'Uploading…', description: CLOSE_HINT };
}

const CLOSE_HINT = 'You can close this. It’ll be on Home when it’s ready.';

function UploadedReceipt({ id }: { id: string }) {
  const trpc = useTRPC();

  const onRemoved = () => {
    haptics.tap();
    router.back();
  };
  const retry = useMutation(trpc.receipt.retry.mutationOptions());
  const discard = useMutation(trpc.receipt.discard.mutationOptions({ onSuccess: onRemoved }));
  const deleteExpense = useMutation(
    trpc.transaction.delete.mutationOptions({ onSuccess: onRemoved }),
  );
  const save = useMutation(
    trpc.receipt.save.mutationOptions({
      onSuccess: () => {
        haptics.success();
        router.back();
      },
    }),
  );
  const isRemoving =
    discard.isPending || discard.isSuccess || deleteExpense.isPending || deleteExpense.isSuccess;

  const receipt = useQuery(
    trpc.receipt.byId.queryOptions(
      { id },
      {
        // Once it's deleted, don't ask the server for it again.
        enabled: !isRemoving,
        refetchInterval: ({ state }) => (state.data?.status === 'processing' ? 2000 : false),
      },
    ),
  );

  useFinishedHaptic(receipt.data?.status);

  if (!receipt.data) {
    return <LoadingOrError queries={[receipt]} />;
  }
  if (receipt.data.status === 'processing') {
    return <ReadingReceipt receipt={receipt.data} onDiscard={() => discard.mutate({ id })} />;
  }

  const { status, expense, failureMessage } = receipt.data;
  if (expense && !expense.canEdit) {
    return <PastExpense expense={expense} items={receipt.data.items} />;
  }
  const removeError = discard.error ?? deleteExpense.error;
  return (
    <ReceiptForm
      receipt={receipt.data}
      saving={save.isPending || save.isSuccess}
      error={save.error}
      onSave={(input) => save.mutate(input)}
      header={
        status === 'failed' ? (
          <View className="gap-3 rounded-2xl bg-card p-5">
            <Text className="font-semibold">{failureMessage}</Text>
            <Text className="text-sm leading-5 text-muted-foreground">
              Fill it in below, or have it read again.
            </Text>
            {retry.error ? <ErrorBox message={errorMessage(retry.error)} /> : null}
            <Button
              variant="secondary"
              className="h-11"
              disabled={retry.isPending}
              onPress={() => retry.mutate({ id })}
            >
              <Text className="font-semibold">Try again</Text>
            </Button>
          </View>
        ) : null
      }
      footer={
        <View className="gap-3">
          {removeError ? <ErrorBox message={errorMessage(removeError)} /> : null}
          <Button
            variant="ghost"
            silent
            disabled={isRemoving}
            onPress={() =>
              expense
                ? confirmRemoval({
                    title: 'Delete this expense?',
                    action: 'Delete',
                    onConfirm: () => deleteExpense.mutate({ id: expense.id }),
                  })
                : confirmDiscard(() => discard.mutate({ id }))
            }
          >
            <Text className="font-semibold text-destructive">
              {expense ? 'Delete expense' : 'Discard receipt'}
            </Text>
          </Button>
          {expense ? <LastChange expense={expense} /> : null}
        </View>
      }
    />
  );
}

function ReadingReceipt({
  receipt,
  onDiscard,
}: {
  receipt: RouterOutputs['receipt']['byId'];
  onDiscard: () => void;
}) {
  const photos = useReceiptPhotos(receipt.id, receipt.pageCount);
  return (
    <ReceiptProgress
      title="Reading your receipt…"
      description={CLOSE_HINT}
      photoUris={photos.data ?? []}
      busy
      onDiscard={onDiscard}
    />
  );
}

function ReceiptProgress({
  title,
  description,
  photoUris,
  busy,
  onDiscard,
}: {
  title: string;
  description: string;
  photoUris: string[];
  busy: boolean;
  onDiscard: () => void;
}) {
  const { colors } = useThemeColors();
  return (
    <View className="flex-1 px-5">
      <View className="flex-1 items-center justify-center gap-6">
        <View className="h-40 flex-row gap-2">
          {photoUris.slice(0, 2).map((uri, index) => (
            <PhotoThumbnail key={uri} uri={uri} page={index + 1} className="h-full" />
          ))}
        </View>
        <View className="items-center gap-2">
          <View className="flex-row items-center gap-2.5">
            {busy ? <ActivityIndicator color={colors.primary} /> : null}
            <Text className="text-xl font-bold">{title}</Text>
          </View>
          <Text className="text-center leading-6 text-muted-foreground">{description}</Text>
        </View>
      </View>
      <Button variant="ghost" silent onPress={() => confirmDiscard(onDiscard)}>
        <Text className="font-semibold text-destructive">Discard receipt</Text>
      </Button>
    </View>
  );
}

function confirmDiscard(onConfirm: () => void) {
  confirmRemoval({ title: 'Discard this receipt?', action: 'Discard', onConfirm });
}

/** Tells you to look back at the phone when the receipt on screen is ready or didn't work. */
function useFinishedHaptic(
  status: QueuedReceipt['status'] | RouterOutputs['receipt']['byId']['status'] | undefined,
) {
  const previous = useRef(status);
  useEffect(() => {
    const wasBusy = previous.current === 'uploading' || previous.current === 'processing';
    previous.current = status;
    if (wasBusy && status === 'needs_review') {
      haptics.success();
    } else if (wasBusy && (status === 'failed' || status === 'rejected')) {
      haptics.error();
    }
  }, [status]);
}
