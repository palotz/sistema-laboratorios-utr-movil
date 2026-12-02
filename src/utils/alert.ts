import { Alert, AlertButton, Platform } from 'react-native';

/**
 * Cross-platform alert helper. On native platforms delegates to `Alert.alert`;
 * on web falls back to `window.confirm` (multi-button) or `window.alert` and
 * triggers the corresponding button callback so navigation flows still run.
 */
export function showAlert(
  title: string,
  message?: string,
  buttons?: AlertButton[]
): void {
  if (Platform.OS !== 'web') {
    Alert.alert(title, message, buttons);
    return;
  }

  const text = message ? `${title}\n\n${message}` : title;

  if (buttons && buttons.length > 1) {
    const cancelBtn = buttons.find((b) => b.style === 'cancel');
    const confirmBtn = buttons.find((b) => b.style !== 'cancel') ?? buttons[buttons.length - 1];
    if (typeof window !== 'undefined' && window.confirm(text)) {
      confirmBtn?.onPress?.();
    } else {
      cancelBtn?.onPress?.();
    }
    return;
  }

  if (typeof window !== 'undefined') {
    window.alert(text);
  }
  buttons?.[0]?.onPress?.();
}
