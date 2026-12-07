import type { RouterOutputs } from '@walletwiz/api';

import { Text } from '@/components/ui/text';
import { firstName } from '@/lib/format';

/** "Edited by Sam" under a shared expense, or who added it if nobody changed it since. */
export function LastChange({ expense }: { expense: RouterOutputs['transaction']['byId'] }) {
  const { partnerName, addedByYou, editedByYou } = expense;
  if (!partnerName) {
    return null;
  }
  const isByYou = editedByYou ?? addedByYou;
  return (
    <Text className="text-center text-sm text-muted-foreground">
      {`${editedByYou === null ? 'Added' : 'Edited'} by ${isByYou ? 'you' : firstName(partnerName)}`}
    </Text>
  );
}
