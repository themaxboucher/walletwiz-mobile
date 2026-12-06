import { ReceiptText } from 'lucide-react-native';

import { EmptyState } from '@/components/empty-state';
import { Screen, ScreenTitle } from '@/components/screen';

export default function TransactionsScreen() {
  return (
    <Screen>
      <ScreenTitle title="Transactions" />
      <EmptyState
        icon={ReceiptText}
        title="Nothing logged yet"
        description="Every expense you log or scan will be listed here, newest first."
      />
    </Screen>
  );
}
