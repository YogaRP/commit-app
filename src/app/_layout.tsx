import { DarkTheme, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import AppTabs from '@/components/app-tabs';
import { Colors } from '@/constants/theme';
import { getDatabase } from '@/db/client';

SplashScreen.preventAutoHideAsync();

export default function TabLayout() {
  useEffect(() => {
    getDatabase().catch(() => undefined);
  }, []);

  return (
    <ThemeProvider value={{ ...DarkTheme, colors: {
      ...DarkTheme.colors,
      background: Colors.dark.background,
      card: Colors.dark.backgroundElement,
      border: '#343A46',
      text: Colors.dark.text,
      primary: '#8DA2FB',
    } }}>
      <AnimatedSplashOverlay />
      <AppTabs />
    </ThemeProvider>
  );
}
