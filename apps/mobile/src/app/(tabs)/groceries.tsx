import { ShoppingBasket } from 'lucide-react-native';

import { EmptyState } from '@/components/empty-state';
import { Screen, ScreenTitle } from '@/components/screen';

export default function GroceriesScreen() {
  return (
    <Screen>
      <ScreenTitle title="Groceries" subtitle="What your grocery trips really cost" />
      <EmptyState
        icon={ShoppingBasket}
        title="No grocery receipts yet"
        description="Scan a grocery receipt to see your top items, categories and stores."
      />
    </Screen>
  );
}
