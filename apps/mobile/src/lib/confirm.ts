import { Alert } from 'react-native';

import { haptics } from './haptics';

/** Asks before removing something. The button that opens it is `silent`, as this has its own haptic. */
export function confirmRemoval({
  title,
  message = 'This can’t be undone.',
  action,
  onConfirm,
}: {
  title: string;
  message?: string;
  /** Label of the red button. */
  action: string;
  onConfirm: () => void;
}) {
  haptics.warning();
  Alert.alert(title, message, [
    { text: 'Cancel', style: 'cancel' },
    { text: action, style: 'destructive', onPress: onConfirm },
  ]);
}
