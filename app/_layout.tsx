import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import 'react-native-reanimated';

import { CelebrationHost } from '@/components/celebration-host';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { configureCelebration } from '@/lib/celebration';
import { getHabitsSnapshot, loadHabits } from '@/lib/habits-store';

export const unstable_settings = {
  anchor: '(tabs)',
};

export default function RootLayout() {
  const colorScheme = useColorScheme();

  useEffect(() => {
    configureCelebration(() => {
      const { settings } = getHabitsSnapshot();
      return {
        soundEnabled: settings.soundEnabled,
        hapticsEnabled: settings.hapticsEnabled,
      };
    });
    loadHabits();
  }, []);

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <Stack>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen
          name="onboarding"
          options={{ headerShown: false, presentation: 'fullScreenModal', gestureEnabled: false }}
        />
        <Stack.Screen name="dev" options={{ title: 'Developer tools' }} />
        <Stack.Screen name="modal" options={{ presentation: 'modal', title: 'Modal' }} />
      </Stack>
      <CelebrationHost />
      <StatusBar style="auto" />
    </ThemeProvider>
  );
}
