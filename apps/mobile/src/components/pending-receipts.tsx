import {
  BillFilled,
  CloudOffFilled,
  RightFilled,
  WarningFilled,
} from '@mingcute/react-native/core-filled';
import { useQuery } from '@tanstack/react-query';
import type { RouterOutputs } from '@walletwiz/api';
import { router } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';

import { SectionTitle } from '@/components/screen';
import { Icon } from '@/components/ui/icon';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import { formatMoney } from '@/lib/format';
import { type QueuedReceipt, useReceiptQueue } from '@/lib/receipt-queue';
import { useTRPC } from '@/lib/trpc';
import { useCurrency } from '@/lib/use-currency';
import { useThemeColors } from '@/lib/use-theme-colors';

type Stage = QueuedReceipt['status'] | RouterOutputs['receipt']['pending'][number]['status'];

const STAGE_TEXT: Record<Exclude<Stage, 'saved'>, string> = {
  uploading: 'Uploading…',
  waiting: 'Waiting for a connection',
  rejected: 'Couldn’t be uploaded',
  processing: 'Reading…',
  needs_review: 'Ready to review',
  failed: 'Couldn’t be read. Tap to fill it in',
};

/** Scanned receipts that aren't expenses yet, on this phone or on the server. */
export function PendingReceipts() {
  const trpc = useTRPC();
  const queue = useReceiptQueue();
  const pending = useQuery(
    trpc.receipt.pending.queryOptions(undefined, {
      refetchInterval: ({ state }) =>
        state.data?.some(({ status }) => status === 'processing') ? 3000 : false,
    }),
  );

  const uploaded = pending.data ?? [];
  // A receipt can be in both for a moment, right after its upload.
  const queued = queue.filter(({ id }) => !uploaded.some((receipt) => receipt.id === id));
  if (queued.length + uploaded.length === 0) {
    return null;
  }

  return (
    <View className="gap-3">
      <SectionTitle>Scanned receipts</SectionTitle>
      <View className="rounded-2xl bg-card">
        {queued.map(({ id, status }) => (
          <PendingRow key={id} id={id} stage={status} />
        ))}
        {uploaded.map(({ id, status, merchantName, totalCents }) => (
          <PendingRow
            key={id}
            id={id}
            stage={status}
            merchantName={merchantName}
            totalCents={totalCents}
          />
        ))}
      </View>
    </View>
  );
}

function PendingRow({
  id,
  stage,
  merchantName,
  totalCents,
}: {
  id: string;
  stage: Stage;
  merchantName?: string | null;
  totalCents?: number | null;
}) {
  const currency = useCurrency();
  return (
    <Pressable
      role="button"
      className="min-h-[64px] flex-row items-center gap-3 px-4 py-2.5 active:opacity-60"
      onPress={() => router.push({ pathname: '/receipt/[id]', params: { id } })}
    >
      <View className="size-10 items-center justify-center rounded-full bg-accent">
        <StageIcon stage={stage} />
      </View>
      <View className="flex-1">
        <Text numberOfLines={1} className="font-medium">
          {merchantName ?? 'Receipt'}
        </Text>
        <Text numberOfLines={1} className="text-sm text-muted-foreground">
          {stage === 'saved' ? '' : STAGE_TEXT[stage]}
        </Text>
      </View>
      {totalCents ? (
        <Text className="font-semibold" style={{ fontVariant: ['tabular-nums'] }}>
          {formatMoney(totalCents, currency)}
        </Text>
      ) : null}
      <Icon as={RightFilled} size={18} className="text-muted-foreground" />
    </Pressable>
  );
}

function StageIcon({ stage }: { stage: Stage }) {
  const { colors } = useThemeColors();
  if (stage === 'uploading' || stage === 'processing') {
    return <ActivityIndicator size="small" color={colors.accentForeground} />;
  }
  if (stage === 'failed' || stage === 'rejected') {
    return <Icon as={WarningFilled} size={20} className="text-warning" />;
  }
  return (
    <Icon
      as={stage === 'waiting' ? CloudOffFilled : BillFilled}
      size={20}
      className="text-accent-foreground"
    />
  );
}
