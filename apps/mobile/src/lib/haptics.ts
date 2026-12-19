import * as Haptics from 'expo-haptics';

/**
 * What each kind of haptic means. iOS plays its own for switches and pickers, and
 * none at all in Low Power Mode or with System Haptics off.
 */
export const haptics = {
  /** A light press, such as a row, a tab or another choice in a picker. */
  tick: () => Haptics.selectionAsync(),
  /** A button, or something you removed. */
  tap: () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light),
  /** Something was saved or is ready. */
  success: () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success),
  /** A question before removing something. */
  warning: () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning),
  /** Something you did failed. */
  error: () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error),
};
