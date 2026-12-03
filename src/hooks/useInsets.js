import { Platform, StatusBar } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/**
 * Safe-area insets with a guaranteed top value on Android. The app draws edge-to-edge, so if the
 * safe-area library reports 0 for the top we fall back to the real status bar height.
 */
export default function useInsets() {
  const insets = useSafeAreaInsets();
  const top =
    Platform.OS === 'android' ? Math.max(insets.top, StatusBar.currentHeight || 0) : insets.top;
  return { ...insets, top };
}
